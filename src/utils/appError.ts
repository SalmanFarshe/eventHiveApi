export interface ValidationErrorItem {
  field: string;
  message: string;
}

export class AppError extends Error {
  statusCode: number;
  errors?: ValidationErrorItem[];

  constructor(
    statusCode: number,
    message: string,
    errors?: ValidationErrorItem[]
  ) {
    super(message);
    this.statusCode = statusCode;
    if (errors) {
      this.errors = errors;
    }
  }
}
