{
    "name": "Planning Calendar – Availability shading (v18)",
    "version": "18.0.1.0.0",
    "depends": ["web", "planning", "hr", "hr_holidays"],
    "assets": {
        "web.assets_backend": [
            "planning_calendar_availability_18/static/src/js/plan_calendar_availability.js",
            "planning_calendar_availability_18/static/src/scss/plan_calendar_availability.scss",
        ],
    },
    "data": [
        "views/planning_calendar_inherit.xml",
        "views/planning_search_inherit.xml",
    ],
    "license": "LGPL-3",
}
