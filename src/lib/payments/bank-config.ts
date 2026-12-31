import { createClient } from "@/lib/supabase/server";
import {
  getVietQRBankConfig,
  resolveVietQRBankConfig,
  type VietQRBankConfig,
} from "./providers";

export async function getActiveVietQRBankConfig(): Promise<VietQRBankConfig> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("system_settings")
      .select(
        "bank_bin, bank_name, bank_account_number, bank_account_name, bank_branch"
      )
      .eq("id", 1)
      .maybeSingle();

    return resolveVietQRBankConfig(data);
  } catch {
    return getVietQRBankConfig();
  }
}
