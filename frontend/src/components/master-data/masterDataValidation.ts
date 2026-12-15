import { z } from "zod";

export const MASTER_LIMITS = {
  NAME_MAX: 255,
  EMAIL_MAX: 255,
  PASSWORD_MIN: 6,
  TITLE_MAX: 5000,
  DESCRIPTION_MAX: 100000,
  BOBOT_MIN: 0,
  BOBOT_MAX: 100,
  WEIGHT_MIN: 1,
  WEIGHT_MAX: 100,
} as const;

export const nameEntitySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama wajib diisi.")
    .max(MASTER_LIMITS.NAME_MAX, `Nama maksimal ${MASTER_LIMITS.NAME_MAX} karakter.`),
});

export const labelSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama label wajib diisi.")
    .max(MASTER_LIMITS.NAME_MAX, `Nama label maksimal ${MASTER_LIMITS.NAME_MAX} karakter.`),
  color: z.string().trim().min(1, "Warna label wajib dipilih."),
});

export const taskWeightSchema = z.object({
  weight: z
    .number({ message: "Bobot harus berupa angka." })
    .int("Bobot harus berupa bilangan bulat.")
    .min(MASTER_LIMITS.WEIGHT_MIN, `Bobot minimal ${MASTER_LIMITS.WEIGHT_MIN}.`)
    .max(MASTER_LIMITS.WEIGHT_MAX, `Bobot maksimal ${MASTER_LIMITS.WEIGHT_MAX}.`),
});

export const roleSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama jabatan (role) wajib diisi.")
    .max(MASTER_LIMITS.NAME_MAX, `Nama jabatan maksimal ${MASTER_LIMITS.NAME_MAX} karakter.`),
  departmentIds: z.array(z.string()),
});

export const createUserSchema = (isEdit: boolean) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(1, "Nama lengkap wajib diisi.")
      .max(MASTER_LIMITS.NAME_MAX, `Nama lengkap maksimal ${MASTER_LIMITS.NAME_MAX} karakter.`),
    email: z
      .string()
      .trim()
      .min(1, "Email wajib diisi.")
      .email("Format email tidak valid.")
      .max(MASTER_LIMITS.EMAIL_MAX, `Email maksimal ${MASTER_LIMITS.EMAIL_MAX} karakter.`),
    password: isEdit
      ? z
          .string()
          .refine(
            (val) => val.length === 0 || val.length >= MASTER_LIMITS.PASSWORD_MIN,
            `Password minimal ${MASTER_LIMITS.PASSWORD_MIN} karakter.`,
          )
      : z
          .string()
          .min(1, "Password wajib diisi.")
          .min(MASTER_LIMITS.PASSWORD_MIN, `Password minimal ${MASTER_LIMITS.PASSWORD_MIN} karakter.`),
    roleId: z.string().trim().min(1, "Jabatan (Role) wajib dipilih."),
    departmentId: z.string().trim().min(1, "Departemen utama wajib dipilih."),
    departmentIds: z.array(z.string()).min(1, "Pilih minimal satu departemen yang dapat diakses."),
  });

export const kpiSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Judul WIG wajib diisi.")
    .max(MASTER_LIMITS.TITLE_MAX, `Judul WIG maksimal ${MASTER_LIMITS.TITLE_MAX.toLocaleString("id-ID")} karakter.`),
  description: z
    .string()
    .max(
      MASTER_LIMITS.DESCRIPTION_MAX,
      `Deskripsi maksimal ${MASTER_LIMITS.DESCRIPTION_MAX.toLocaleString("id-ID")} karakter.`,
    ),
  targetDate: z
    .date({ message: "Tanggal target wajib dipilih." })
    .nullable()
    .refine((val): val is Date => val instanceof Date && !Number.isNaN(val.getTime()), {
      message: "Tanggal target wajib dipilih.",
    }),
  departmentId: z.string(),
  bobotKpi: z
    .number({ message: "Bobot WIG harus berupa angka." })
    .min(MASTER_LIMITS.BOBOT_MIN, "Bobot WIG tidak boleh negatif.")
    .max(MASTER_LIMITS.BOBOT_MAX, "Bobot WIG maksimal 100%."),
});

export const masterBoardSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Judul Board wajib diisi.")
      .max(MASTER_LIMITS.TITLE_MAX, `Judul Board maksimal ${MASTER_LIMITS.TITLE_MAX.toLocaleString("id-ID")} karakter.`),
    description: z
      .string()
      .max(
        MASTER_LIMITS.DESCRIPTION_MAX,
        `Deskripsi maksimal ${MASTER_LIMITS.DESCRIPTION_MAX.toLocaleString("id-ID")} karakter.`,
      ),
    startDate: z.string(),
    targetDate: z.string(),
    bobotBoard: z
      .number({ message: "Bobot Board harus berupa angka." })
      .min(MASTER_LIMITS.BOBOT_MIN, "Bobot Board tidak boleh negatif.")
      .max(MASTER_LIMITS.BOBOT_MAX, "Bobot Board maksimal 100%."),
  })
  .refine(
    (data) => !data.startDate || !data.targetDate || data.targetDate >= data.startDate,
    {
      message: "Tanggal target tidak boleh lebih awal dari tanggal mulai.",
      path: ["targetDate"],
    },
  );

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; fieldErrors: Record<string, string>; message: string };

export function validateWithSchema<T>(
  schema: z.ZodType<T>,
  values: unknown,
): ValidationResult<T> {
  const parsed = schema.safeParse(values);
  if (parsed.success) {
    return { success: true, data: parsed.data };
  }

  const fieldErrors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0] || "_form");
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }

  const firstMessage =
    parsed.error.issues[0]?.message || "Periksa kembali isian formulir Anda.";

  return {
    success: false,
    fieldErrors,
    message: firstMessage,
  };
}
