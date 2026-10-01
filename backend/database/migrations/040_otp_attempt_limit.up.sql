-- Cap OTP guesses per issued code. VerifyOTP increments attempts in the
-- same statement that reads the code, so parallel guesses cannot exceed
-- the limit.
ALTER TABLE otp_codes ADD COLUMN IF NOT EXISTS attempts INTEGER NOT NULL DEFAULT 0;
