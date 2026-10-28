import "server-only";
import { Resend } from "resend";
import { serverEnv } from "@/lib/env";

export function getResend() {
  return new Resend(serverEnv().RESEND_API_KEY);
}
