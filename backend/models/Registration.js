const mongoose = require("mongoose");

const registrationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true,
      validate: {
        validator: (v) => {
          return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(v);
        },
        message: (props) => `${props.value} is not a valid email address!`,
      },
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password should be at least 6 characters"],
    },
    // NEW FIELD - Department
    department: {
      dep_id: {
        type: Number,
        required: [true, "Department is required"]
      },
      dep_name: {
        type: String,
        required: [true, "Department name is required"]
      }
    },
    role: { 
      type: String,
      enum: ['student', 'professor', 'admin'],
      default: 'student'
    },
    u_id: {
      type: Number,
      unique: true,
    },
    removed: {
      type: Boolean,
      default: false,
    },
    enabled: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Keep existing methods...
registrationSchema.statics.generateUniqueUId = async function () {
  const latestUser = await this.findOne().sort({ u_id: -1 }).exec();
  const newUId = latestUser ? latestUser.u_id + 1 : 1;
  return newUId;
};

registrationSchema.pre("save", async function (next) {
  if (this.isNew) {
    try {
      const uId = await this.constructor.generateUniqueUId();
      this.u_id = uId;
    } catch (error) {
      console.error("Error generating u_id:", error);
      throw new Error("Failed to generate u_id");
    }
  }
  next();
});

const Registration = mongoose.model("Registration", registrationSchema);
module.exports = Registration;