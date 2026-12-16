const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      index: true,
    },

    productName: {
      type: String,
      required: true,
      trim: true,
    },

    productCategory: {
      type: String,
      trim: true,
      default: "",
    },

    productCategories: {
      type: [String],
      default: [],
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    intendedUse: {
      type: String,
      trim: true,
      default: "",
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },

    material: {
      type: String,
      trim: true,
      default: "",
    },

    materialGrade: {
      type: String,
      trim: true,
      default: "",
    },

    process: {
      type: String,
      trim: true,
      default: "",
    },

    preferredRegion: {
      type: String,
      enum: [
        "",
        "Asia",
        "Europe",
      ],
      default: "",
    },

    preferredCountry: {
      type: String,
      trim: true,
      default: "",
    },

    targetMarket: {
      type: String,
      trim: true,
      default: "",
    },

    deliveryLocation: {
      type: String,
      trim: true,
      default: "",
    },

    requiredDeliveryDate: {
      type: Date,
      default: null,
    },

    packagingRequirements: {
      type: String,
      trim: true,
      default: "",
    },

    dimensions: {
      shape: {
        type: String,
        enum: [
          "",
          "cuboid",
          "cylinder",
          "stepped-cylinder",
          "bottle-profile",
          "sphere",
          "cone",
          "frustum",
          "plate",
          "tube",
          "rod",
          "disc",
          "ring",
          "extrusion",
          "polygonal",
          "custom",
          "multi-component",
        ],
        default: "",
      },

      unit: {
        type: String,
        enum: ["", "mm", "cm", "m", "in", "ft"],
        default: "",
      },

      // Legacy fields retained for existing projects and API consumers
      length: { type: Number, min: 0 },
      width: { type: Number, min: 0 },
      height: { type: Number, min: 0 },

      measurements: {
        sections: {
          type: [
            {
              _id: false,
              diameter: { type: Number, min: 0, required: true },
              length: { type: Number, min: 0, required: true },
            },
          ],
          default: [],
          validate: {
            validator: (sections) => sections.length <= 20,
            message: "A stepped cylinder cannot contain more than 20 sections.",
          },
        },
        diameter: { type: Number, min: 0 },
        innerDiameter: { type: Number, min: 0 },
        outerDiameter: { type: Number, min: 0 },
        radius: { type: Number, min: 0 },
        thickness: { type: Number, min: 0 },
        depth: { type: Number, min: 0 },
        angle: { type: Number, min: 0 },
        customMeasurements: {
          type: [
            {
              name: { type: String, trim: true },
              value: { type: Number, min: 0 },
              unit: { type: String, trim: true, default: "" },
            },
          ],
          default: [],
        },
      },

      components: {
        type: [
          {
            name: { type: String, trim: true, default: "" },
            shape: {
              type: String,
              enum: [
                "",
                "cuboid",
                "cylinder",
                "stepped-cylinder",
                "bottle-profile",
                "sphere",
                "cone",
                "frustum",
                "plate",
                "tube",
                "rod",
                "disc",
                "ring",
                "extrusion",
                "polygonal",
                "custom",
              ],
              default: "",
            },
            quantity: { type: Number, min: 1, default: 1 },
            unit: {
              type: String,
              enum: ["", "mm", "cm", "m", "in", "ft"],
              default: "",
            },
            // Representative/group position retained for compatibility.
            position: {
              x: { type: Number },
              y: { type: Number },
              z: { type: Number },
            },
            // Individual centre coordinates for repeated component instances.
            instances: {
              type: [
                {
                  _id: false,
                  x: { type: Number },
                  y: { type: Number },
                  z: { type: Number },
                },
              ],
              default: [],
            },
            measurements: {
              sections: {
                type: [
                  {
                    _id: false,
                    diameter: { type: Number, min: 0, required: true },
                    length: { type: Number, min: 0, required: true },
                  },
                ],
                default: [],
                validate: {
                  validator: (sections) => sections.length <= 20,
                  message: "A stepped cylinder cannot contain more than 20 sections.",
                },
              },
              length: { type: Number, min: 0 },
              width: { type: Number, min: 0 },
              height: { type: Number, min: 0 },
              diameter: { type: Number, min: 0 },
              innerDiameter: { type: Number, min: 0 },
              outerDiameter: { type: Number, min: 0 },
              radius: { type: Number, min: 0 },
              thickness: { type: Number, min: 0 },
              depth: { type: Number, min: 0 },
              angle: { type: Number, min: 0 },
              customMeasurements: {
                type: [
                  {
                    name: { type: String, trim: true },
                    value: { type: Number, min: 0 },
                    unit: { type: String, trim: true, default: "" },
                  },
                ],
                default: [],
              },
            },
            technicalRequirements: {
              type: String,
              trim: true,
              default: "",
            },
          },
        ],
        default: [],
      },
    },

    technicalRequirements: {
      tolerances: { type: String, trim: true, default: "" },
      surfaceFinish: { type: String, trim: true, default: "" },
      standards: { type: String, trim: true, default: "" },
      certifications: { type: String, trim: true, default: "" },
      additionalRequirements: { type: String, trim: true, default: "" },
    },

    // Existing records retain the default Confirmed status for compatibility.
    // New customer projects explicitly start as Customer Review.
    specificationStatus: {
      type: String,
      enum: ["Customer Review", "Confirmed"],
      default: "Confirmed",
    },

    specificationsConfirmedAt: {
      type: Date,
      default: null,
    },

    specificationsConfirmedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      default: null,
    },

    cadFile: {
      originalName: String,
      filePath: String,
      fileType: String,
      publicId: String,
    },

    status: {
      type: String,
      enum: ["Draft", "Processing", "Ready for Matching", "Completed"],
      default: "Draft",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Project", projectSchema);
