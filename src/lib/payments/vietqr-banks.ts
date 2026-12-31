export interface VietnamBank {
  bin: string;
  shortName: string;
  fullName: string;
}

export const VIETNAM_BANKS: readonly VietnamBank[] = [
  { bin: "970436", shortName: "Vietcombank", fullName: "Ngân hàng TMCP Ngoại thương Việt Nam" },
  { bin: "970415", shortName: "VietinBank", fullName: "Ngân hàng TMCP Công thương Việt Nam" },
  { bin: "970418", shortName: "BIDV", fullName: "Ngân hàng TMCP Đầu tư và Phát triển Việt Nam" },
  { bin: "970405", shortName: "Agribank", fullName: "Ngân hàng Nông nghiệp và Phát triển Nông thôn" },
  { bin: "970407", shortName: "Techcombank", fullName: "Ngân hàng TMCP Kỹ thương Việt Nam" },
  { bin: "970422", shortName: "MB Bank", fullName: "Ngân hàng TMCP Quân đội" },
  { bin: "970416", shortName: "ACB", fullName: "Ngân hàng TMCP Á Châu" },
  { bin: "970432", shortName: "VPBank", fullName: "Ngân hàng TMCP Việt Nam Thịnh Vượng" },
  { bin: "970423", shortName: "TPBank", fullName: "Ngân hàng TMCP Tiên Phong" },
  { bin: "970403", shortName: "Sacombank", fullName: "Ngân hàng TMCP Sài Gòn Thương Tín" },
  { bin: "970437", shortName: "HDBank", fullName: "Ngân hàng TMCP Phát triển TP.HCM" },
  { bin: "970441", shortName: "VIB", fullName: "Ngân hàng TMCP Quốc tế Việt Nam" },
  { bin: "970443", shortName: "SHB", fullName: "Ngân hàng TMCP Sài Gòn - Hà Nội" },
  { bin: "970426", shortName: "MSB", fullName: "Ngân hàng TMCP Hàng Hải" },
  { bin: "970448", shortName: "OCB", fullName: "Ngân hàng TMCP Phương Đông" },
  { bin: "970440", shortName: "SeABank", fullName: "Ngân hàng TMCP Đông Nam Á" },
  { bin: "970431", shortName: "Eximbank", fullName: "Ngân hàng TMCP Xuất Nhập Khẩu" },
  { bin: "970449", shortName: "LPBank", fullName: "Ngân hàng TMCP Lộc Phát Việt Nam" },
  { bin: "970428", shortName: "Nam A Bank", fullName: "Ngân hàng TMCP Nam Á" },
  { bin: "970425", shortName: "ABBank", fullName: "Ngân hàng TMCP An Bình" },
  { bin: "970409", shortName: "Bac A Bank", fullName: "Ngân hàng TMCP Bắc Á" },
  { bin: "970454", shortName: "BVBank", fullName: "Ngân hàng TMCP Bản Việt" },
  { bin: "546034", shortName: "Cake", fullName: "Ngân hàng số Cake by VPBank" },
  { bin: "546035", shortName: "Ubank", fullName: "Ngân hàng số Ubank by VPBank" },
];
