const mongoose = require('mongoose');

const requestSchema = new mongoose.Schema({
    patientName: {
        type: String,
        required: true
    },
    location: {
        lat: Number,
        lng: Number
    },
    symptoms: {
        type: String,
        default: ""
    },
    emergencyType: {
        type: String,
        default: "Other"
    },
    triageInfo: {
        level: {
            type: String,
            enum: ['high', 'medium', 'low', 'none'],
            default: 'none'
        },
        label: {
            type: String,
            default: ''
        }
    },
    status: {
        type: String,
        enum: ["pending", "accepted", "on_the_way", "arrived", "completed"],
        default: "pending"
    },
    // The logged-in doctor who accepted the SOS. It is a User account (role 'doctor'),
    // not an entry of the public Doctor list, so it must point at the User model.
    doctor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    doctorLocation: {
        lat: Number,
        lng: Number
    },
    ambulance: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Ambulance'
    },
    ambulanceLocation: {
        lat: Number,
        lng: Number
    }
}, { timestamps: true });

module.exports = mongoose.model('Request', requestSchema);