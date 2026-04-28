const mongoose = require("mongoose");

const SKILLS = [
  "First Aid",
  "Logistics",
  "Medical",
  "Engineering",
  "Search & Rescue",
  "Communication",
  "Water & Sanitation"
];

const PRIORITIES = ["Critical", "High", "Medium"];
const STATUSES = ["Pending", "Active", "Completed"];

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [5, "Title must be at least 5 characters"]
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [200, "Description cannot exceed 200 characters"]
    },
    priority: {
      type: String,
      enum: { values: PRIORITIES, message: "Priority must be Critical, High, or Medium" },
      required: true,
      default: "Medium"
    },
    minVolunteers: {
      type: Number,
      required: true,
      min: [1, "Minimum volunteers must be at least 1"],
      validate: {
        validator: Number.isInteger,
        message: "Minimum volunteers must be an integer"
      }
    },
    requiredSkills: {
      type: [String],
      default: [],
      validate: {
        validator: function (arr) {
          return arr.every((s) => SKILLS.includes(s));
        },
        message: "Required skills must be from the defined skill set"
      }
    },
    assignedVolunteers: [
      { type: mongoose.Schema.Types.ObjectId, ref: "Volunteer" }
    ],
    status: {
      type: String,
      enum: { values: STATUSES, message: "Status must be Pending, Active, or Completed" },
      default: "Pending"
    }
  },
  { timestamps: true }
);

taskSchema.statics.SKILLS = SKILLS;
taskSchema.statics.PRIORITIES = PRIORITIES;
taskSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model("Task", taskSchema);
