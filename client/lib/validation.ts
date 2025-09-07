import { toast } from "@/hooks/use-toast";

export interface ValidationRule {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  custom?: (value: any) => boolean;
  message?: string;
}

export interface ValidationErrors {
  [key: string]: string;
}

export class FormValidator {
  private rules: { [key: string]: ValidationRule } = {};
  private errors: ValidationErrors = {};

  addRule(field: string, rule: ValidationRule) {
    this.rules[field] = rule;
    return this;
  }

  validate(data: { [key: string]: any }): {
    isValid: boolean;
    errors: ValidationErrors;
  } {
    this.errors = {};

    for (const [field, rule] of Object.entries(this.rules)) {
      const value = data[field];
      const error = this.validateField(value, rule, field);
      if (error) {
        this.errors[field] = error;
      }
    }

    return {
      isValid: Object.keys(this.errors).length === 0,
      errors: this.errors,
    };
  }

  private validateField(
    value: any,
    rule: ValidationRule,
    field: string,
  ): string | null {
    // Required validation
    if (
      rule.required &&
      (!value || (typeof value === "string" && value.trim() === ""))
    ) {
      return rule.message || `${this.formatFieldName(field)} is required`;
    }

    // Skip other validations if value is empty and not required
    if (!value || (typeof value === "string" && value.trim() === "")) {
      return null;
    }

    // String length validations
    if (typeof value === "string") {
      if (rule.minLength && value.length < rule.minLength) {
        return (
          rule.message ||
          `${this.formatFieldName(field)} must be at least ${rule.minLength} characters`
        );
      }

      if (rule.maxLength && value.length > rule.maxLength) {
        return (
          rule.message ||
          `${this.formatFieldName(field)} must not exceed ${rule.maxLength} characters`
        );
      }

      if (rule.pattern && !rule.pattern.test(value)) {
        return (
          rule.message || `${this.formatFieldName(field)} format is invalid`
        );
      }
    }

    // Custom validation
    if (rule.custom && !rule.custom(value)) {
      return rule.message || `${this.formatFieldName(field)} is invalid`;
    }

    return null;
  }

  private formatFieldName(field: string): string {
    return field
      .replace(/([A-Z])/g, " $1")
      .replace(/^./, (str) => str.toUpperCase())
      .trim();
  }

  showErrors() {
    if (Object.keys(this.errors).length > 0) {
      const firstError = Object.values(this.errors)[0];
      toast({
        title: "Validation Error",
        description: firstError,
        variant: "destructive",
      });
    }
  }
}

// Pre-defined validation patterns
export const patterns = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phone: /^\+?[\d\s\-\(\)]+$/,
  alphanumeric: /^[a-zA-Z0-9]+$/,
  interactionId: /^INT-\d{4}-\d{3}$/,
};

// Common validation rules
export const commonRules = {
  required: { required: true },
  email: {
    pattern: patterns.email,
    message: "Please enter a valid email address",
  },
  title: { required: true, minLength: 5, maxLength: 100 },
  description: { required: true, minLength: 10, maxLength: 500 },
  partner: { required: true },
  category: { required: true },
  roi: { required: true, minLength: 20, maxLength: 300 },
};

// Quick validation helper
export const validateForm = (
  data: any,
  rules: { [key: string]: ValidationRule },
) => {
  const validator = new FormValidator();

  for (const [field, rule] of Object.entries(rules)) {
    validator.addRule(field, rule);
  }

  return validator.validate(data);
};

// File validation
export const validateFile = (
  file: File | null,
  options: {
    required?: boolean;
    maxSize?: number; // in MB
    allowedTypes?: string[];
  } = {},
): string | null => {
  if (options.required && !file) {
    return "File is required";
  }

  if (!file) return null;

  if (options.maxSize && file.size > options.maxSize * 1024 * 1024) {
    return `File size must not exceed ${options.maxSize}MB`;
  }

  if (options.allowedTypes && !options.allowedTypes.includes(file.type)) {
    return `File type not allowed. Allowed types: ${options.allowedTypes.join(", ")}`;
  }

  return null;
};

export default FormValidator;
