const Volunteer = require("../models/Volunteer");
const Task = require("../models/Task");

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

exports.listVolunteers = asyncHandler(async (req, res) => {
  const { availability, search } = req.query;
  const filter = {};
  if (availability) filter.availability = availability;
  if (search) {
    const re = new RegExp(search, "i");
    filter.$or = [{ name: re }, { email: re }];
  }
  const volunteers = await Volunteer.find(filter).sort({ createdAt: -1 });
  res.json(volunteers);
});

exports.getVolunteer = asyncHandler(async (req, res) => {
  const volunteer = await Volunteer.findById(req.params.id);
  if (!volunteer) return res.status(404).json({ message: "Volunteer not found" });
  res.json(volunteer);
});

exports.createVolunteer = asyncHandler(async (req, res) => {
  const { name, email, skills } = req.body;

  const exists = await Volunteer.findOne({ email: (email || "").toLowerCase().trim() });
  if (exists) return res.status(409).json({ message: "Volunteer email already registered" });

  const volunteer = await Volunteer.create({
    name,
    email,
    skills: Array.isArray(skills) ? skills : [],
    availability: "Available"
  });
  res.status(201).json(volunteer);
});

exports.updateVolunteer = asyncHandler(async (req, res) => {
  const allowed = ["name", "email", "skills", "availability"];
  const update = {};
  allowed.forEach((k) => {
    if (req.body[k] !== undefined) update[k] = req.body[k];
  });

  const volunteer = await Volunteer.findByIdAndUpdate(req.params.id, update, {
    new: true,
    runValidators: true,
    context: "query"
  });
  if (!volunteer) return res.status(404).json({ message: "Volunteer not found" });
  res.json(volunteer);
});

exports.deleteVolunteer = asyncHandler(async (req, res) => {
  const volunteer = await Volunteer.findById(req.params.id);
  if (!volunteer) return res.status(404).json({ message: "Volunteer not found" });

  await Task.updateMany(
    { assignedVolunteers: volunteer._id },
    { $pull: { assignedVolunteers: volunteer._id } }
  );

  await volunteer.deleteOne();
  res.json({ message: "Volunteer deleted", id: req.params.id });
});

exports.setAvailability = asyncHandler(async (req, res) => {
  const { availability } = req.body;
  if (!Volunteer.AVAILABILITY.includes(availability)) {
    return res.status(400).json({ message: "Invalid availability" });
  }
  const volunteer = await Volunteer.findByIdAndUpdate(
    req.params.id,
    { availability },
    { new: true, runValidators: true, context: "query" }
  );
  if (!volunteer) return res.status(404).json({ message: "Volunteer not found" });
  res.json(volunteer);
});
