import express from "express";
import multer from "multer";
import { upload } from "../config/Cloudinary.js";
import Authmiddleware from "../middlewares/Authmiddleware.js";
import Rideronboardauth from "../middlewares/Rideronboardauth.js";
import Ratelimit from "../middlewares/Ratelimit.js";
import {
    RiderRegister, RiderLogin, OnboardingStatus, SavePersonal, SaveVehicle, SaveDocuments, SubmitOnboarding,
} from "../controllers/Riderauthcontroller.js";
import {
    RiderLogout, MyProfile, UpdateProfile, GetAvailability, SetAvailability, DeleteAccount,
} from "../controllers/Ridercontroller.js";

const Riderroute = express.Router();

const limit = (max) => Ratelimit(60 * 1000, max, 5 * 60 * 1000);

// memory upload with limits: 5MB per file, max 6 files; upload errors become a clean 400
const uploader = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 6 } });

const files = (fields) => (req, res, next) => {
    uploader.fields(fields)(req, res, (err) => {
        if (!err) return next();
        const message = err.code === "LIMIT_FILE_SIZE"
            ? "Each image must be less than 5MB !!!"
            : `Upload error: ${err.message}`;
        return res.status(400).json({ success: false, message });
    });
};

const anyUpload = (req, res, next) => {
    uploader.any()(req, res, (err) => {
        if (!err) return next();
        return res.status(400).json({ success: false, message: `Upload error: ${err.message}` });
    });
};

// ---- register (name, email, password OR full details) and login (verified riders only) ----

/**
 * @swagger
 * /api/auth/v6/rider/register:
 *   post:
 *     summary: Rider Registration
 *     description: >
 *       Step 1 of onboarding. Send only name, email and password to get an onboarding token and continue with the
 *       personal / vehicle / documents steps. If phone or vehicleType is also sent, the rider account is created
 *       directly and goes to admin verification (no token is returned).
 *     tags:
 *       - Rider Onboarding
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RiderRegisterBody'
 *         multipart/form-data:
 *           schema:
 *             allOf:
 *               - $ref: '#/components/schemas/RiderRegisterBody'
 *               - type: object
 *                 properties:
 *                   profile_pic:
 *                     type: string
 *                     format: binary
 *                     description: Optional profile photo (field name profile_pic or photo)
 *     responses:
 *       201:
 *         description: Registered. With only name/email/password the response has an onboarding token and the application; with full details it has underVerification true and the rider.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Registered success, now fill your details to finish onboarding
 *                 token:
 *                   type: string
 *                   description: Onboarding token (only for the step-by-step flow)
 *                 underVerification:
 *                   type: boolean
 *                   description: true when the account was created directly
 *                 data:
 *                   oneOf:
 *                     - $ref: '#/components/schemas/RiderApplication'
 *                     - $ref: '#/components/schemas/Rider'
 *       400:
 *         description: Invalid name, email, weak password, invalid phone or vehicle type, or upload error
 *       409:
 *         description: Email or phone already registered, or registration already started (login to continue)
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
Riderroute.post("/rider/register", limit(5), anyUpload, RiderRegister);

/**
 * @swagger
 * /api/auth/v6/rider/login:
 *   post:
 *     summary: Rider Login
 *     description: >
 *       Login with email (or phone) and password. A verified rider gets a normal token. A rider whose onboarding is
 *       unfinished gets an onboarding token (onboardingRequired true). Riders waiting for admin approval or rejected
 *       cannot log in.
 *     tags:
 *       - Rider Onboarding
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 example: rider@gmail.com
 *               phone:
 *                 type: string
 *                 description: Can be used instead of email
 *                 example: "9876543210"
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Rider@12345
 *     responses:
 *       200:
 *         description: Login successful (check onboardingRequired)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Login successfull !!!
 *                 onboardingRequired:
 *                   type: boolean
 *                   example: false
 *                 token:
 *                   type: string
 *                 data:
 *                   oneOf:
 *                     - $ref: '#/components/schemas/Rider'
 *                     - $ref: '#/components/schemas/RiderApplication'
 *       400:
 *         description: Email/phone or password missing
 *       401:
 *         description: Invalid email or password
 *       403:
 *         description: Account under verification (underVerification true), rejected (rejected true) or disabled
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
Riderroute.post("/rider/login", limit(5), RiderLogin);

// ---- remaining steps, needs the onboarding token that register / login returns ----

/**
 * @swagger
 * /api/auth/v6/rider/onboarding/status:
 *   get:
 *     summary: Onboarding Status
 *     description: Shows which onboarding steps are finished and the next step to do.
 *     tags:
 *       - Rider Onboarding
 *     security:
 *       - OnboardingAuth: []
 *     responses:
 *       200:
 *         description: Onboarding status
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/RiderApplication'
 *       401:
 *         description: Token missing, invalid or expired
 *       403:
 *         description: Not an onboarding token
 *       404:
 *         description: Registration not found or already completed (login instead)
 *       429:
 *         description: Too many requests (rate limit)
 */
Riderroute.get("/rider/onboarding/status", limit(30), Rideronboardauth, OnboardingStatus);

/**
 * @swagger
 * /api/auth/v6/rider/onboarding/personal:
 *   put:
 *     summary: Onboarding Step 1 - Personal Details
 *     description: Save phone, date of birth, gender, address and emergency contact. Profile picture is optional. The address and emergency contact can be sent as flat fields (street, city, state, pincode, emergency_contact_name, emergency_contact_phone) or as JSON strings.
 *     tags:
 *       - Rider Onboarding
 *     security:
 *       - OnboardingAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - phone
 *               - date_of_birth
 *               - gender
 *               - street
 *               - city
 *               - state
 *               - pincode
 *               - emergency_contact_name
 *               - emergency_contact_phone
 *             properties:
 *               phone:
 *                 type: string
 *                 example: "9876543210"
 *               date_of_birth:
 *                 type: string
 *                 description: YYYY-MM-DD, rider must be at least 18 years old
 *                 example: "1998-05-20"
 *               gender:
 *                 type: string
 *                 enum: [male, female, other]
 *                 example: male
 *               street:
 *                 type: string
 *                 example: MG Road
 *               city:
 *                 type: string
 *                 example: Hyderabad
 *               state:
 *                 type: string
 *                 example: Telangana
 *               pincode:
 *                 type: string
 *                 description: 6 digit pincode
 *                 example: "500001"
 *               emergency_contact_name:
 *                 type: string
 *                 example: Ravi Kumar
 *               emergency_contact_phone:
 *                 type: string
 *                 description: Must be different from the rider's phone
 *                 example: "9123456780"
 *               profile_pic:
 *                 type: string
 *                 format: binary
 *                 description: Optional (jpg, jpeg, png, webp, gif - max 5 MB)
 *     responses:
 *       200:
 *         description: Personal details saved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Personal details saved
 *                 data:
 *                   $ref: '#/components/schemas/RiderApplication'
 *       400:
 *         description: Invalid or missing field, under 18, invalid image type, or file too large
 *       401:
 *         description: Token missing, invalid or expired
 *       404:
 *         description: Registration not found or already completed
 *       409:
 *         description: Phone number already used
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
Riderroute.put("/rider/onboarding/personal", limit(15), Rideronboardauth,
    files([{ name: "profile_pic", maxCount: 1 }]), SavePersonal);

/**
 * @swagger
 * /api/auth/v6/rider/onboarding/vehicle:
 *   put:
 *     summary: Onboarding Step 2 - Vehicle Details
 *     description: Save vehicle type, name, number and images. Bike and scooter need a vehicle name, number plate and at least one image. Bicycle needs only the type. Sending new images replaces all old ones.
 *     tags:
 *       - Rider Onboarding
 *     security:
 *       - OnboardingAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - vehicleType
 *             properties:
 *               vehicleType:
 *                 type: string
 *                 enum: [bicycle, bike, scooter]
 *                 example: bike
 *               vehicleName:
 *                 type: string
 *                 description: Required for bike / scooter
 *                 example: Honda Shine
 *               vehicleNumber:
 *                 type: string
 *                 description: Required for bike / scooter
 *                 example: TS09AB1234
 *               vehicle_images:
 *                 type: array
 *                 maxItems: 4
 *                 items:
 *                   type: string
 *                   format: binary
 *                 description: Up to 4 images (max 5 MB each). Required for bike / scooter the first time.
 *     responses:
 *       200:
 *         description: Vehicle details saved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Vehicle details saved
 *                 data:
 *                   $ref: '#/components/schemas/RiderApplication'
 *       400:
 *         description: Invalid or missing field, invalid vehicle number, invalid image type, or file too large
 *       401:
 *         description: Token missing, invalid or expired
 *       404:
 *         description: Registration not found or already completed
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
Riderroute.put("/rider/onboarding/vehicle", limit(15), Rideronboardauth,
    files([{ name: "vehicle_images", maxCount: 4 }]), SaveVehicle);

/**
 * @swagger
 * /api/auth/v6/rider/onboarding/documents:
 *   put:
 *     summary: Onboarding Step 3 - Documents
 *     description: Save Aadhaar (required), driving licence (required for bike / scooter) and PAN (optional). Document images are stored privately. Only the last 4 digits of Aadhaar are kept. The vehicle step must be done first.
 *     tags:
 *       - Rider Onboarding
 *     security:
 *       - OnboardingAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - aadhaarNumber
 *               - aadhaar_image
 *             properties:
 *               aadhaarNumber:
 *                 type: string
 *                 description: 12 digit Aadhaar number
 *                 example: "234567890123"
 *               aadhaar_image:
 *                 type: string
 *                 format: binary
 *               licenseNumber:
 *                 type: string
 *                 description: Required for bike / scooter
 *                 example: TS0920200012345
 *               license_image:
 *                 type: string
 *                 format: binary
 *                 description: Required for bike / scooter
 *               panNumber:
 *                 type: string
 *                 description: Optional
 *                 example: ABCDE1234F
 *               pan_image:
 *                 type: string
 *                 format: binary
 *                 description: Optional (needs panNumber)
 *     responses:
 *       200:
 *         description: Documents saved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Documents saved
 *                 data:
 *                   $ref: '#/components/schemas/RiderApplication'
 *       400:
 *         description: Vehicle step not done, invalid number, missing image, invalid image type, or file too large
 *       401:
 *         description: Token missing, invalid or expired
 *       404:
 *         description: Registration not found or already completed
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
Riderroute.put("/rider/onboarding/documents", limit(15), Rideronboardauth,
    files([{ name: "license_image", maxCount: 1 }, { name: "aadhaar_image", maxCount: 1 }, { name: "pan_image", maxCount: 1 }]),
    SaveDocuments);

/**
 * @swagger
 * /api/auth/v6/rider/onboarding/submit:
 *   post:
 *     summary: Onboarding Step 4 - Submit
 *     description: Finish onboarding. The rider account is created and sent for admin verification (24-48 hours). No login token is returned - the rider can log in only after the admin approves.
 *     tags:
 *       - Rider Onboarding
 *     security:
 *       - OnboardingAuth: []
 *     responses:
 *       201:
 *         description: Submitted for admin verification
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Your account is under verification. Please wait 24 - 48 hours for admin verification.
 *                 underVerification:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Rider'
 *       400:
 *         description: Some steps are not finished (the missing array lists them)
 *       401:
 *         description: Token missing, invalid or expired
 *       404:
 *         description: Registration not found or already completed
 *       409:
 *         description: Phone or email already used
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
Riderroute.post("/rider/onboarding/submit", limit(10), Rideronboardauth, SubmitOnboarding);

// ---- logged-in rider ----

/**
 * @swagger
 * /api/auth/v6/rider/logout:
 *   post:
 *     summary: Rider Logout
 *     description: Logout the rider. The token in the Authorization header is blacklisted.
 *     tags:
 *       - Rider Account
 *     security:
 *       - RiderAuth: []
 *     responses:
 *       200:
 *         description: Logged out
 *       401:
 *         description: Unauthorized - token missing, invalid, expired or already logged out
 *       403:
 *         description: Not a rider token, or account disabled
 *       500:
 *         description: Internal server error
 */
Riderroute.post("/rider/logout", Authmiddleware, RiderLogout);

/**
 * @swagger
 * /api/auth/v6/rider/me:
 *   get:
 *     summary: My Profile
 *     description: Get the logged-in rider's profile.
 *     tags:
 *       - Rider Account
 *     security:
 *       - RiderAuth: []
 *     responses:
 *       200:
 *         description: Profile fetched
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Rider'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Not a rider token, or account disabled
 *       429:
 *         description: Too many requests (rate limit)
 */
Riderroute.get("/rider/me", limit(20), Authmiddleware, MyProfile);

/**
 * @swagger
 * /api/auth/v6/rider/me:
 *   put:
 *     summary: Update My Profile
 *     description: Update name, phone and/or profile picture. Send only what you want to change.
 *     tags:
 *       - Rider Account
 *     security:
 *       - RiderAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Prashanth Kumar
 *               phone:
 *                 type: string
 *                 example: "9876543210"
 *               profile_pic:
 *                 type: string
 *                 format: binary
 *                 description: jpg, jpeg, png, webp, gif - max 5 MB
 *     responses:
 *       200:
 *         description: Profile updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Profile updated successfully!
 *                 data:
 *                   $ref: '#/components/schemas/Rider'
 *       400:
 *         description: Invalid name or phone, phone already used, invalid image, or nothing to update
 *       401:
 *         description: Unauthorized
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
Riderroute.put("/rider/me", limit(15), Authmiddleware, upload.single("profile_pic"), UpdateProfile);

/**
 * @swagger
 * /api/auth/v6/rider/availability:
 *   get:
 *     summary: Get Online Status
 *     description: Get whether the rider is online or offline. (If isOnline, online or status is sent as a query parameter, it also changes the status - prefer PATCH for that.)
 *     tags:
 *       - Rider Account
 *     security:
 *       - RiderAuth: []
 *     responses:
 *       200:
 *         description: Current status
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 isOnline:
 *                   type: boolean
 *                   example: false
 *                 message:
 *                   type: string
 *                   example: You are offline now
 *                 data:
 *                   $ref: '#/components/schemas/Rider'
 *       401:
 *         description: Unauthorized
 *       429:
 *         description: Too many requests (rate limit)
 */
Riderroute.get("/rider/availability", limit(30), Authmiddleware, GetAvailability);

/**
 * @swagger
 * /api/auth/v6/rider/availability/online:
 *   get:
 *     summary: Go Online (shortcut)
 *     description: Shortcut that sets the rider online. Same as PATCH /rider/availability with isOnline true.
 *     tags:
 *       - Rider Account
 *     security:
 *       - RiderAuth: []
 *     responses:
 *       200:
 *         description: You are online now
 *       401:
 *         description: Unauthorized
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
Riderroute.get("/rider/availability/online", limit(30), Authmiddleware, (req, res) => {
    req.body = { isOnline: true };
    return SetAvailability(req, res);
});

/**
 * @swagger
 * /api/auth/v6/rider/availability/offline:
 *   get:
 *     summary: Go Offline (shortcut)
 *     description: Shortcut that sets the rider offline. Not allowed while the rider has active deliveries.
 *     tags:
 *       - Rider Account
 *     security:
 *       - RiderAuth: []
 *     responses:
 *       200:
 *         description: You are offline now
 *       400:
 *         description: Finish your active deliveries before going offline
 *       401:
 *         description: Unauthorized
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
Riderroute.get("/rider/availability/offline", limit(30), Authmiddleware, (req, res) => {
    req.body = { isOnline: false };
    return SetAvailability(req, res);
});

/**
 * @swagger
 * /api/auth/v6/rider/availability:
 *   patch:
 *     summary: Set Online / Offline
 *     description: Go online or offline. Going online refreshes the available deliveries. Going offline is not allowed while the rider has active deliveries.
 *     tags:
 *       - Rider Account
 *     security:
 *       - RiderAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - isOnline
 *             properties:
 *               isOnline:
 *                 type: boolean
 *                 example: true
 *     responses:
 *       200:
 *         description: Status changed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: You are online now
 *                 data:
 *                   $ref: '#/components/schemas/Rider'
 *       400:
 *         description: isOnline is not true/false, or active deliveries must be finished first
 *       401:
 *         description: Unauthorized
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 *   post:
 *     summary: Set Online / Offline (POST)
 *     description: Same as PATCH /rider/availability.
 *     tags:
 *       - Rider Account
 *     security:
 *       - RiderAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - isOnline
 *             properties:
 *               isOnline:
 *                 type: boolean
 *                 example: false
 *     responses:
 *       200:
 *         description: Status changed
 *       400:
 *         description: isOnline is not true/false, or active deliveries must be finished first
 *       401:
 *         description: Unauthorized
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
Riderroute.patch("/rider/availability", limit(15), Authmiddleware, SetAvailability);
Riderroute.post("/rider/availability", limit(15), Authmiddleware, SetAvailability);

/**
 * @swagger
 * /api/auth/v6/rider/account:
 *   delete:
 *     summary: Delete My Account
 *     description: Permanently delete the rider account and its stored images. Not allowed while the rider has active deliveries.
 *     tags:
 *       - Rider Account
 *     security:
 *       - RiderAuth: []
 *     responses:
 *       200:
 *         description: Account deleted
 *       400:
 *         description: Finish your active deliveries before deleting the account
 *       401:
 *         description: Unauthorized
 *       429:
 *         description: Too many requests (rate limit - 3 per minute)
 *       500:
 *         description: Internal server error
 */
// account deletion
Riderroute.delete("/rider/account", limit(3), Authmiddleware, DeleteAccount);

export default Riderroute;