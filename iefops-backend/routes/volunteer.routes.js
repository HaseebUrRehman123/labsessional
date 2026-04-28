const express = require("express");
const ctrl = require("../controllers/volunteer.controller");

const router = express.Router();

router.get("/", ctrl.listVolunteers);
router.post("/", ctrl.createVolunteer);
router.get("/:id", ctrl.getVolunteer);
router.put("/:id", ctrl.updateVolunteer);
router.delete("/:id", ctrl.deleteVolunteer);

router.patch("/:id/availability", ctrl.setAvailability);

module.exports = router;
