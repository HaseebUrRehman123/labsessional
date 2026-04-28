const express = require("express");
const ctrl = require("../controllers/task.controller");

const router = express.Router();

router.get("/", ctrl.listTasks);
router.post("/", ctrl.createTask);
router.get("/:id", ctrl.getTask);
router.put("/:id", ctrl.updateTask);
router.delete("/:id", ctrl.deleteTask);

router.patch("/:id/status/cycle", ctrl.cycleStatus);
router.patch("/:id/status", ctrl.setStatus);

router.post("/:id/assign", ctrl.assignVolunteer);
router.post("/:id/unassign", ctrl.unassignVolunteer);

module.exports = router;
