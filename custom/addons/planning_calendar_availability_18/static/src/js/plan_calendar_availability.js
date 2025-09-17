/** @odoo-module **/

import { patch } from "@web/core/utils/patch";
import { CalendarRenderer } from "@web/views/calendar/calendar_renderer";
import { useService } from "@web/core/utils/hooks";

function pxPerMinute(column) {
    // infer height from first hour cell
    const hour = column.querySelector('.o_calendar_hour_row, .fc-timegrid-slot');
    if (!hour) return 1;
    // 60 minutes per hour row
    return hour.getBoundingClientRect().height / 60;
}

patch(CalendarRenderer.prototype, "planning_calendar_availability", {
    setup() {
        this._super(...arguments);
        this.rpc = useService("rpc");
    },

    async onRenderInfo(info) {
        await this._super(info);

        const arch = this.props.archInfo?.arch?.attrs || {};
        const resField = arch.resource_field;
        if (!resField || resField !== "employee_id") return;

        // Determine current window
        const start = this.props.model.range && this.props.model.range.start;
        const stop  = this.props.model.range && this.props.model.range.end;
        if (!start || !stop) return;

        // Get employee ids currently visible in the side legend (or from records)
        const employeeIds = Array.from(this.el.querySelectorAll('.o_resource_filter_item[data-res-id].o_checked'))
            .map(n => Number(n.dataset.resId));
        // Fallback: collect from current dataset
        if (!employeeIds.length) {
            const records = this.props.model.records || [];
            const ids = new Set();
            for (const r of records) {
                if (r.employee_id && r.employee_id[0]) ids.add(r.employee_id[0]);
            }
            employeeIds.push(...ids);
        }
        if (!employeeIds.length) return;

        // Ask server for unavailability per employee
        const bands = await this.rpc("/planning/availability", {
            employee_ids: employeeIds,
            date_start: start.toJSDate ? start.toJSDate().toISOString() : start.toISOString(),
            date_stop:  stop.toJSDate ?  stop.toJSDate().toISOString()  : stop.toISOString(),
        });

        // Render: one column per employee in the calendar grid
        // Locate columns (week/day timegrid columns)
        const columns = this.el.querySelectorAll('.o_calendar_timegrid_col, .fc-timegrid-col');
        if (!columns.length) return;

        // Align bands inside each column
        columns.forEach(col => {
            const empId = Number(col.getAttribute("data-employee-id")) || null; // if you inject such data
            const perMin = pxPerMinute(col);
            const colTop = col.getBoundingClientRect().top;

            // When we don't have per-column employee-id, we simply draw the same
            // shading in all columns for the selected employee (single selection case).
            const targetIds = empId ? [empId] :
                (employeeIds.length === 1 ? [employeeIds[0]] : []);

            targetIds.forEach(id => {
                (bands[id] || []).forEach(b => {
                    const s = new Date(b.start);
                    const e = new Date(b.stop);

                    // Compute vertical offset in minutes from day start (00:00)
                    const minutesFromMidnight = (d) => d.getHours() * 60 + d.getMinutes();

                    const band = document.createElement("div");
                    band.className = "o_planning_unavailable_band";
                    band.style.position = "absolute";
                    band.style.left = "0";
                    band.style.right = "0";
                    band.style.top = (minutesFromMidnight(s) * perMin) + "px";
                    band.style.height = ((minutesFromMidnight(e) - minutesFromMidnight(s)) * perMin) + "px";
                    col.appendChild(band);
                });
            });
        });
    },
});
