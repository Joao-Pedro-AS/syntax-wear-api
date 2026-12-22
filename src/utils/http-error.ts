export class HttpError extends Error {
  constructor(
    message: string,
    public readonly statusCode: 400 | 404,
  ) {
    super(message);
    this.name = "HttpError";
  }
}
