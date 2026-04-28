const Task = require("../models/Task");
const Volunteer = require("../models/Volunteer");

const STATUS_FLOW = ["Pending", "Active", "Completed"];

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

exports.listTasks = asyncHandler(async (req, res) => {
  const { priority, search, status } = req.query;
  const filter = {};
  if (priority && priority !== "All") filter.priority = priority;
  if (status) filter.status = status;
  if (search) filter.title = { $regex: search, $options: "i" };

  const tasks = await Task.find(filter)
    .sort({ createdAt: -1 })
    .populate("assignedVolunteers", "name email skills availability");

  res.json(tasks);
});

exports.getTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id)
    .populate("assignedVolunteers", "name email skills availability");
  if (!task) return res.status(404).json({ message: "Task not found" });
  res.json(task);
});

exports.createTask = asyncHandler(async (req, res) => {
  const { title, description, priority, minVolunteers, requiredSkills } = req.body;

  const task = await Task.create({
    title,
    description,
    priority,
    minVolunteers,
    requiredSkills: Array.isArray(requiredSkills) ? requiredSkills : [],
    assignedVolunteers: [],
    status: "Pending"
  });

  res.status(201).json(task);
});

exports.updateTask = asyncHandler(async (req, res) => {
  const allowed = ["title", "description", "priority", "minVolunteers", "requiredSkills", "status"];
  const update = {};
  allowed.forEach((k) => {
    if (req.body[k] !== undefined) update[k] = req.body[k];
  });

  const task = await Task.findByIdAndUpdate(req.params.id, update, {
    new: true,
    runValidators: true,
    context: "query"
  }).populate("assignedVolunteers", "name email skills availability");

  if (!task) return res.status(404).json({ message: "Task not found" });
  res.json(task);
});

exports.deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) return res.status(404).json({ message: "Task not found" });

  if (task.assignedVolunteers && task.assignedVolunteers.length) {
    await Volunteer.updateMany(
      { _id: { $in: task.assignedVolunteers } },
      { $set: { availability: "Available" } }
    );
  }

  await task.deleteOne();
  res.json({ message: "Task deleted", id: req.params.id });
});

exports.cycleStatus = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) return res.status(404).json({ message: "Task not found" });

  const idx = STATUS_FLOW.indexOf(task.status);
  task.status = STATUS_FLOW[(idx + 1) % STATUS_FLOW.length];
  await task.save();
  res.json(task);
});

exports.setStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!STATUS_FLOW.includes(status)) {
    return res.status(400).json({ message: "Invalid status" });
  }
  const task = await Task.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true, context: "query" }
  );
  if (!task) return res.status(404).json({ message: "Task not found" });
  res.json(task);
});

exports.assignVolunteer = asyncHandler(async (req, res) => {
  const { volunteerId } = req.body;
  if (!volunteerId) return res.status(400).json({ message: "volunteerId is required" });

  const [task, volunteer] = await Promise.all([
    Task.findById(req.params.id),
    Volunteer.findById(volunteerId)
  ]);
  if (!task) return res.status(404).json({ message: "Task not found" });
  if (!volunteer) return res.status(404).json({ message: "Volunteer not found" });
  if (volunteer.availability !== "Available") {
    return res.status(409).json({ message: "Volunteer is not available" });
  }

  if (!task.assignedVolunteers.some((v) => v.toString() === volunteer._id.toString())) {
    task.assignedVolunteers.push(volunteer._id);
  }
  volunteer.availability = "On Task";

  await Promise.all([task.save(), volunteer.save()]);
  await task.populate("assignedVolunteers", "name email skills availability");
  res.json(task);
});

exports.unassignVolunteer = asyncHandler(async (req, res) => {
  const { volunteerId } = req.body;
  if (!volunteerId) return res.status(400).json({ message: "volunteerId is required" });

  const task = await Task.findById(req.params.id);
  if (!task) return res.status(404).json({ message: "Task not found" });

  task.assignedVolunteers = task.assignedVolunteers.filter(
    (id) => id.toString() !== volunteerId
  );
  await task.save();

  const stillAssigned = await Task.exists({ assignedVolunteers: volunteerId });
  if (!stillAssigned) {
    await Volunteer.findByIdAndUpdate(volunteerId, { availability: "Available" });
  }

  await task.populate("assignedVolunteers", "name email skills availability");
  res.json(task);
});
