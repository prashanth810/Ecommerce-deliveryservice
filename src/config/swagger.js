import swaggerJsdoc from "swagger-jsdoc";
import path from "path";
import { fileURLToPath } from "url";
import Envs from "../utils/Envs.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const options = {
    definition: {
        openapi: "3.0.0",

        info: {
            title: "Rider / Delivery Microservice API",
            version: "1.0.0",
            description:
                "Swagger documentation for Rider registration & onboarding, rider account, deliveries, customer delivery OTP and admin rider verification APIs",
        },

        servers: [
            {
                // uses the PORT from your .env file
                url: `http://localhost:${Envs.PORT || 2006}`,
                description: "Local Development Server",
            },
            // Add your deployed (Render) URL here when you want to test live:
            // { url: "https://your-rider-service.onrender.com", description: "Production Server" },
        ],

        components: {
            // Click "Authorize" in Swagger UI and fill the token that the API needs.
            securitySchemes: {
                RiderAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                    description: "Rider login token (role: delivery) - from POST /rider/login",
                },
                OnboardingAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                    description: "Onboarding token (role: rider_onboarding) - from POST /rider/register or POST /rider/login while onboarding is unfinished",
                },
                CustomerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                    description: "Customer login token (role: user) - from the Auth service login",
                },
                AdminBearer: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                    description: "Admin login token (role: admin) - from the Auth service login",
                },
                AdminKey: {
                    type: "apiKey",
                    in: "header",
                    name: "x-admin-key",
                    description: "Admin secret key (alternative to the admin token)",
                },
            },

            schemas: {
                ApiResponse: {
                    type: "object",
                    properties: {
                        success: { type: "boolean", example: true },
                        message: { type: "string", example: "Operation successful" },
                    },
                },

                ErrorResponse: {
                    type: "object",
                    properties: {
                        success: { type: "boolean", example: false },
                        message: { type: "string", example: "Something went wrong !!!" },
                    },
                },

                Address: {
                    type: "object",
                    properties: {
                        street: { type: "string", example: "MG Road" },
                        city: { type: "string", example: "Hyderabad" },
                        state: { type: "string", example: "Telangana" },
                        pincode: { type: "string", example: "500001" },
                    },
                },

                EmergencyContact: {
                    type: "object",
                    properties: {
                        name: { type: "string", example: "Ravi Kumar" },
                        phone: { type: "string", example: "9123456780" },
                    },
                },

                // password hash and private document ids are never returned
                Rider: {
                    type: "object",
                    properties: {
                        _id: { type: "string", example: "665f1c2e8a1b2c3d4e5f6a7b" },
                        name: { type: "string", example: "Prashanth" },
                        email: { type: "string", example: "rider@gmail.com" },
                        phone: { type: "string", example: "9876543210" },
                        profile_pic: { type: "string", example: "https://res.cloudinary.com/demo/image/upload/v1/riders/profile_pic/abc.jpg" },
                        role: { type: "string", example: "delivery" },
                        vehicleType: { type: "string", enum: ["bicycle", "bike", "scooter"], example: "bike" },
                        vehicleName: { type: "string", example: "Honda Shine" },
                        vehicleNumber: { type: "string", example: "TS09AB1234" },
                        vehicleImages: { type: "array", items: { type: "string" } },
                        licenseNumber: { type: "string", example: "TS0920200012345" },
                        date_of_birth: { type: "string", format: "date-time" },
                        gender: { type: "string", enum: ["male", "female", "other"], example: "male" },
                        address: { $ref: "#/components/schemas/Address" },
                        emergency_contact: { $ref: "#/components/schemas/EmergencyContact" },
                        is_active: { type: "boolean", example: true },
                        is_verified: { type: "boolean", example: true },
                        verification_status: { type: "string", enum: ["pending", "verified", "rejected"], example: "verified" },
                        verification_notes: { type: "string", example: "Verified by admin" },
                        verifiedAt: { type: "string", format: "date-time", nullable: true },
                        isOnline: { type: "boolean", example: false },
                        createdAt: { type: "string", format: "date-time" },
                        updatedAt: { type: "string", format: "date-time" },
                    },
                },

                // what the onboarding APIs return (applicationView)
                RiderApplication: {
                    type: "object",
                    properties: {
                        _id: { type: "string", example: "665f1c2e8a1b2c3d4e5f7777" },
                        name: { type: "string", example: "Prashanth" },
                        email: { type: "string", example: "rider@gmail.com" },
                        status: { type: "string", enum: ["ONBOARDING", "COMPLETED"], example: "ONBOARDING" },
                        steps: {
                            type: "object",
                            properties: {
                                personal: { type: "boolean", example: false },
                                vehicle: { type: "boolean", example: false },
                                documents: { type: "boolean", example: false },
                            },
                        },
                        nextStep: { type: "string", enum: ["personal", "vehicle", "documents", "submit"], example: "personal" },
                        personal: {
                            type: "object",
                            properties: {
                                phone: { type: "string", example: "9876543210" },
                                date_of_birth: { type: "string", format: "date-time", nullable: true },
                                gender: { type: "string", example: "male" },
                                profile_pic: { type: "string", example: "" },
                                address: { $ref: "#/components/schemas/Address" },
                                emergency_contact: { $ref: "#/components/schemas/EmergencyContact" },
                            },
                        },
                        vehicle: {
                            type: "object",
                            properties: {
                                vehicleType: { type: "string", example: "bike" },
                                vehicleName: { type: "string", example: "Honda Shine" },
                                vehicleNumber: { type: "string", example: "TS09AB1234" },
                                vehicleImages: { type: "array", items: { type: "string" } },
                            },
                        },
                        documents: {
                            type: "object",
                            properties: {
                                licenseNumber: { type: "string", example: "TS0920200012345" },
                                hasLicenseImage: { type: "boolean", example: true },
                                aadhaarLast4: { type: "string", example: "1234" },
                                hasAadhaarImage: { type: "boolean", example: true },
                                hasPanNumber: { type: "boolean", example: false },
                                hasPanImage: { type: "boolean", example: false },
                            },
                        },
                    },
                },

                DeliveryItem: {
                    type: "object",
                    properties: {
                        name: { type: "string", example: "Organic Tomatoes" },
                        weight: { type: "string", example: "500g" },
                        quantity: { type: "integer", example: 2 },
                        image: { type: "string", example: "https://res.cloudinary.com/demo/image/upload/v1/p.jpg" },
                    },
                },

                // what a rider sees BEFORE accepting (area only, no phone / full address / name)
                DeliveryPreview: {
                    type: "object",
                    properties: {
                        _id: { type: "string", example: "665f1c2e8a1b2c3d4e5f8888" },
                        orderId: { type: "string", example: "ORD-1001" },
                        storeName: { type: "string", example: "Prashanth General Store" },
                        pickupAddress: { type: "string", example: "Shop 4, Market Road, Hyderabad" },
                        dropArea: {
                            type: "object",
                            properties: {
                                city: { type: "string", example: "Hyderabad" },
                                pincode: { type: "string", example: "500001" },
                                landmark: { type: "string", example: "Near City Mall" },
                            },
                        },
                        items: { type: "array", items: { $ref: "#/components/schemas/DeliveryItem" } },
                        itemCount: { type: "integer", example: 3 },
                        paymentMethod: { type: "string", enum: ["COD", "ONLINE"], example: "COD" },
                        amountToCollect: { type: "number", example: 450 },
                        createdAt: { type: "string", format: "date-time" },
                    },
                },

                // full delivery (declinedBy, history, otp fields are hidden)
                Delivery: {
                    type: "object",
                    properties: {
                        _id: { type: "string", example: "665f1c2e8a1b2c3d4e5f8888" },
                        orderId: { type: "string", example: "ORD-1001" },
                        customerId: { type: "string", example: "665f1c2e8a1b2c3d4e5f0001" },
                        customerName: { type: "string", example: "Prashanth" },
                        customerPhone: { type: "string", example: "9876543210" },
                        customerEmail: { type: "string", example: "customer@gmail.com" },
                        address: { type: "object", description: "Drop address snapshot", example: { full_name: "Prashanth", city: "Hyderabad", pincode: "500001" } },
                        pickupAddress: { type: "string", example: "Shop 4, Market Road, Hyderabad" },
                        storeName: { type: "string", example: "Prashanth General Store" },
                        storePhone: { type: "string", example: "9000000000" },
                        items: { type: "array", items: { $ref: "#/components/schemas/DeliveryItem" } },
                        paymentMethod: { type: "string", enum: ["COD", "ONLINE"], example: "COD" },
                        amountToCollect: { type: "number", example: 450 },
                        status: { type: "string", enum: ["PENDING", "ACCEPTED", "PICKED_UP", "DELIVERED", "CANCELLED"], example: "ACCEPTED" },
                        riderId: { type: "string", nullable: true, example: "665f1c2e8a1b2c3d4e5f6a7b" },
                        acceptedAt: { type: "string", format: "date-time", nullable: true },
                        pickedUpAt: { type: "string", format: "date-time", nullable: true },
                        deliveredAt: { type: "string", format: "date-time", nullable: true },
                        cancelledAt: { type: "string", format: "date-time", nullable: true },
                        cancelReason: { type: "string" },
                        codCollected: { type: "boolean", example: false },
                        orderSynced: { type: "boolean", example: true },
                        createdAt: { type: "string", format: "date-time" },
                        updatedAt: { type: "string", format: "date-time" },
                    },
                },

                RiderRegisterBody: {
                    type: "object",
                    required: ["name", "email", "password"],
                    description:
                        "Send only name, email and password to start the step-by-step onboarding (returns an onboarding token). Send phone and/or vehicleType as well to create the rider account in one go (goes straight to admin verification).",
                    properties: {
                        name: { type: "string", example: "Prashanth" },
                        email: { type: "string", example: "rider@gmail.com" },
                        password: { type: "string", format: "password", example: "Rider@12345" },
                        phone: { type: "string", example: "9876543210" },
                        vehicleType: { type: "string", enum: ["bicycle", "bike", "scooter"], example: "bike" },
                        vehicleNumber: { type: "string", example: "TS09AB1234" },
                        vehicleModel: { type: "string", example: "Honda Shine" },
                        address: { type: "string", description: "Street (all-in-one registration)", example: "MG Road" },
                        city: { type: "string", example: "Hyderabad" },
                        pincode: { type: "string", example: "500001" },
                        gender: { type: "string", enum: ["male", "female", "other"], example: "male" },
                        dob: { type: "string", example: "1998-05-20" },
                    },
                },
            },
        },

        tags: [
            { name: "Rider Onboarding", description: "Rider registration, login and the step-by-step onboarding (personal -> vehicle -> documents -> submit)" },
            { name: "Rider Account", description: "Logged-in rider: profile, online/offline status, logout and delete account" },
            { name: "Deliveries", description: "Open jobs, accept / decline / cancel, pickup, resend OTP, deliver with customer OTP, active jobs and history" },
            { name: "Customer Delivery OTP", description: "Customer sees the OTP to tell the rider at the door" },
            { name: "Admin Rider Verification", description: "Admin approves or rejects rider accounts" },
        ],
    },

    // Read Swagger comments from route files
    apis: [
        path.join(__dirname, "../routes/*.js").replace(/\\/g, "/"),
    ],
};

const swaggerSpec = swaggerJsdoc(options);

export default swaggerSpec;