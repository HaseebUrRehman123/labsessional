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

const AVAILABILITY = ["Available", "On Task"];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const volunteerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      unique: true,
      match: [EMAIL_REGEX, "Email is not a valid format"]
    },
    skills: {
      type: [String],
      validate: [
        {
          validator: function (arr) {
            return Array.isArray(arr) && arr.length >= 1;
          },
          message: "At least one skill must be selected"
        },
        {
          validator: function (arr) {
            return arr.every((s) => SKILLS.includes(s));
          },
          message: "Skills must be from the defined skill set"
        }
      ]
    },
    availability: {
      type: String,
      enum: { values: AVAILABILITY, message: "Availability must be Available or On Task" },
      default: "Available"
    }
  },
  { timestamps: true }
);

volunteerSchema.statics.SKILLS = SKILLS;
volunteerSchema.statics.AVAILABILITY = AVAILABILITY;

module.exports = mongoose.model("Volunteer", volunteerSchema);
