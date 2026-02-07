// utils/mailer.js
const nodemailer = require("nodemailer");

/**
 * Create transporter using Gmail SMTP.
 * Use Gmail "App Password" instead of your real password.
 */
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER || "your-email@gmail.com",
    pass: process.env.EMAIL_PASS || "your-app-password",
  },
});

/**
 * Send OTP via email
 * @param {string} email - Receiver email
 * @param {string} otp - One-time password to send
 */
async function sendOTP(email, otp) {
  try {
    const mailOptions = {
      from: `"Voting System" <${process.env.EMAIL_USER || "your-email@gmail.com"}>`,
      to: email,
      subject: "Your OTP Code - Voting System Verification",
      html: `
        <div style="background: #f7f9fc; padding: 20px; border-radius: 12px; font-family: Arial, sans-serif; color: #333;">
          <h2 style="color: #007bff; margin-bottom: 10px;">Voting System Verification</h2>
          <p style="font-size: 15px;">Dear user,</p>
          <p style="font-size: 15px;">Your One-Time Password (OTP) for account verification is:</p>
          <h1 style="color: #222; background: #e9ecef; padding: 10px 25px; border-radius: 10px; width: fit-content;">${otp}</h1>
          <p style="font-size: 14px; margin-top: 10px;">This OTP will expire in <b>2 minutes</b>.</p>
          <p style="font-size: 13px; color: #777;">If you didn’t request this code, please ignore this email.</p>
          <hr style="margin: 20px 0; border: none; border-top: 1px solid #ddd;"/>
          <p style="font-size: 13px; color: #999;">© ${new Date().getFullYear()} Voting System | All Rights Reserved</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`OTP sent to ${email}`);
  } catch (error) {
    console.error("Error sending OTP email:", error.message);
    throw new Error("Failed to send OTP email");
  }
}

/**
 * Send General Notification Email (for results, updates, etc.)
 * @param {string} email - Receiver email
 * @param {string} subject - Subject line
 * @param {string} message - HTML message content
 */
async function sendNotification(email, subject, message) {
  try {
    const mailOptions = {
      from: `"Voting System" <${process.env.EMAIL_USER || "your-email@gmail.com"}>`,
      to: email,
      subject,
      html: `
        <div style="background: #ffffff; padding: 20px; border-radius: 10px; font-family: Arial, sans-serif;">
          <h3 style="color: #007bff;">${subject}</h3>
          <p style="font-size: 15px; color: #444;">${message}</p>
          <hr style="margin-top: 20px; border: none; border-top: 1px solid #eee;"/>
          <p style="font-size: 13px; color: #888;">This message was sent automatically by the Voting System.</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`Notification sent to ${email}`);
  } catch (error) {
    console.error("Error sending notification:", error.message);
  }
}

/**
 * Test transporter connection (optional utility)
 */
async function verifyTransporter() {
  try {
    await transporter.verify();
    console.log("Mail transporter is ready to send messages.");
  } catch (error) {
    console.error("Mail transporter configuration error:", error);
  }
}

module.exports = {
  sendOTP,
  sendNotification,
  verifyTransporter,
};
