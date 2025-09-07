interface OTPResponse {
  success: boolean;
  message: string;
  otp?: string; // Only for demo purposes - in production this would not be returned
  expiresAt?: Date;
}

interface OTPVerificationResponse {
  success: boolean;
  message: string;
  isValid?: boolean;
}

class OTPService {
  private readonly DEMO_PHONE = "+91-9339048067";
  private currentOTP: string | null = null;
  private otpExpiresAt: Date | null = null;
  private readonly OTP_VALIDITY_MINUTES = 5;

  async generateOTP(phoneNumber: string): Promise<OTPResponse> {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 1500));

    // Check if phone number matches the configured one
    if (phoneNumber !== this.DEMO_PHONE) {
      return {
        success: false,
        message: "Phone number not authorized for OTP authentication",
      };
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(
      Date.now() + this.OTP_VALIDITY_MINUTES * 60 * 1000,
    );

    // Store OTP (in production, this would be stored securely on server)
    this.currentOTP = otp;
    this.otpExpiresAt = expiresAt;

    console.log(
      `🔐 OTP Generated for ${phoneNumber}: ${otp} (Valid until ${expiresAt.toLocaleTimeString()})`,
    );

    // Simulate SMS sending
    return {
      success: true,
      message: `OTP sent successfully to ${phoneNumber}`,
      otp: otp, // Only for demo - remove in production
      expiresAt: expiresAt,
    };
  }

  async verifyOTP(
    phoneNumber: string,
    enteredOTP: string,
  ): Promise<OTPVerificationResponse> {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 1000));

    if (phoneNumber !== this.DEMO_PHONE) {
      return {
        success: false,
        message: "Phone number not authorized",
      };
    }

    if (!this.currentOTP || !this.otpExpiresAt) {
      return {
        success: false,
        message: "No OTP generated. Please request a new OTP.",
      };
    }

    if (new Date() > this.otpExpiresAt) {
      this.clearOTP();
      return {
        success: false,
        message: "OTP has expired. Please request a new OTP.",
      };
    }

    if (enteredOTP !== this.currentOTP) {
      return {
        success: false,
        message: "Invalid OTP. Please check and try again.",
      };
    }

    // OTP is valid
    this.clearOTP();
    return {
      success: true,
      message: "OTP verified successfully",
      isValid: true,
    };
  }

  private clearOTP(): void {
    this.currentOTP = null;
    this.otpExpiresAt = null;
  }

  isOTPValid(): boolean {
    return (
      this.currentOTP !== null &&
      this.otpExpiresAt !== null &&
      new Date() <= this.otpExpiresAt
    );
  }

  getOTPExpiryTime(): Date | null {
    return this.otpExpiresAt;
  }

  getConfiguredPhoneNumber(): string {
    return this.DEMO_PHONE;
  }
}

export const otpService = new OTPService();
export type { OTPResponse, OTPVerificationResponse };
