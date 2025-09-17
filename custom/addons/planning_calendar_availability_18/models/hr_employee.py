from odoo import models, fields

class HREmployee(models.Model):
    _inherit = "hr.employee"

    def _get_leave_intervals(self, date_start, date_stop):
        Holiday = self.env["hr.leave"].sudo()
        leaves = Holiday.search([
            ("employee_id", "in", self.ids),
            ("state", "=", "validate"),
            ("date_from", "<", date_stop),
            ("date_to", ">", date_start),
        ])
        out = {}
        for emp in self:
            out[emp.id] = []
        for l in leaves:
            out[l.employee_id.id].append((
                fields.Datetime.to_datetime(l.date_from),
                fields.Datetime.to_datetime(l.date_to),
            ))
        return out
