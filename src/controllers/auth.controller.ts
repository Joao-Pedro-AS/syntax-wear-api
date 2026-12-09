import { FastifyReply, FastifyRequest } from "fastify";
import { loginUser, registerUser } from "../services/auth.service";
import { AuthRequest, RegisterRequest } from "../types";
import { loginSchema, registerSchema } from "../utils/validators";

export const register = async (
  request: FastifyRequest,
  reply: FastifyReply,
) => {
  const validationRegister = registerSchema.parse(request.body as RegisterRequest);

  const user = await registerUser(validationRegister);

  const token = request.server.jwt.sign({ userId: user.id });

  reply.status(201).send({
    user,
    token,
  });
};

export const login = async (
  request: FastifyRequest<{ Body: AuthRequest }>,
  reply: FastifyReply,
) => {
  const validationLogin = loginSchema.parse(request.body as AuthRequest);

  const user = await loginUser(validationLogin);

  const token = request.server.jwt.sign({ userId: user.id });
  reply.status(200).send({
    user,
    token,
  });
};
