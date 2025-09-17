from odoo import http, fields
from odoo.http import request

def _merge(ranges):
    ranges = sorted(ranges, key=lambda x: x[0])
    out = []
    for s, e in ranges:
        if not out or s > out[-1][1]:
            out.append([s, e])
        else:
            out[-1][1] = max(out[-1][1], e)
    return out

def _invert(window_start, window_stop, allowed):
    cur = window_start
    out = []
    for s, e in sorted(allowed, key=lambda x: x[0]):
        if s > cur:
            out.append((cur, s))
        cur = max(cur, e)
    if cur < window_stop:
        out.append((cur, window_stop))
    return out

class PlanningCalendarAvailability(http.Controller):
    @http.route("/planning/availability", type="json", auth="user")
    def availability(self, employee_ids, date_start, date_stop):
        ds = fields.Datetime.from_string(date_start)
        de = fields.Datetime.from_string(date_stop)

        Employee = request.env["hr.employee"].sudo()
        employees = Employee.browse(employee_ids)

        # 1) working intervals from resource calendars
        avail = {}
        for emp in employees:
            rc = emp.resource_calendar_id or request.env.ref("resource.resource_calendar_std")
            intervals = rc._work_intervals(ds, de, resource=emp.resource_resource_id)
            avail[emp.id] = intervals

        # 2) unavailability from time off
        leave_map = employees._get_leave_intervals(ds, de)

        # 3) unavailable = outside working + leaves
        result = {}
        for emp in employees:
            outside = _invert(ds, de, avail.get(emp.id, []))
            full = outside + leave_map.get(emp.id, [])
            merged = _merge(full)
            result[emp.id] = [{"start": s.isoformat(), "stop": e.isoformat()} for s, e in merged]
        return result
