export interface Pais {
  codigo: string;
  nombre: string;
  prefijo: string;
}

/** Lista curada: hispanohablantes primero, luego frecuentes. */
export const PAISES: Pais[] = [
  { codigo: "ES", nombre: "España", prefijo: "+34" },
  { codigo: "MX", nombre: "México", prefijo: "+52" },
  { codigo: "AR", nombre: "Argentina", prefijo: "+54" },
  { codigo: "CO", nombre: "Colombia", prefijo: "+57" },
  { codigo: "CL", nombre: "Chile", prefijo: "+56" },
  { codigo: "PE", nombre: "Perú", prefijo: "+51" },
  { codigo: "VE", nombre: "Venezuela", prefijo: "+58" },
  { codigo: "EC", nombre: "Ecuador", prefijo: "+593" },
  { codigo: "GT", nombre: "Guatemala", prefijo: "+502" },
  { codigo: "CU", nombre: "Cuba", prefijo: "+53" },
  { codigo: "BO", nombre: "Bolivia", prefijo: "+591" },
  { codigo: "DO", nombre: "República Dominicana", prefijo: "+1" },
  { codigo: "HN", nombre: "Honduras", prefijo: "+504" },
  { codigo: "PY", nombre: "Paraguay", prefijo: "+595" },
  { codigo: "SV", nombre: "El Salvador", prefijo: "+503" },
  { codigo: "NI", nombre: "Nicaragua", prefijo: "+505" },
  { codigo: "CR", nombre: "Costa Rica", prefijo: "+506" },
  { codigo: "PA", nombre: "Panamá", prefijo: "+507" },
  { codigo: "UY", nombre: "Uruguay", prefijo: "+598" },
  { codigo: "PR", nombre: "Puerto Rico", prefijo: "+1" },
  { codigo: "US", nombre: "Estados Unidos", prefijo: "+1" },
  { codigo: "GB", nombre: "Reino Unido", prefijo: "+44" },
  { codigo: "FR", nombre: "Francia", prefijo: "+33" },
  { codigo: "DE", nombre: "Alemania", prefijo: "+49" },
  { codigo: "IT", nombre: "Italia", prefijo: "+39" },
  { codigo: "PT", nombre: "Portugal", prefijo: "+351" },
  { codigo: "NL", nombre: "Países Bajos", prefijo: "+31" },
  { codigo: "BE", nombre: "Bélgica", prefijo: "+32" },
  { codigo: "CH", nombre: "Suiza", prefijo: "+41" },
  { codigo: "IE", nombre: "Irlanda", prefijo: "+353" },
  { codigo: "BR", nombre: "Brasil", prefijo: "+55" },
  { codigo: "CA", nombre: "Canadá", prefijo: "+1" },
  { codigo: "JP", nombre: "Japón", prefijo: "+81" },
  { codigo: "AU", nombre: "Australia", prefijo: "+61" },
  { codigo: "MA", nombre: "Marruecos", prefijo: "+212" },
  { codigo: "OTHER", nombre: "Otro", prefijo: "+" },
];

export function findPais(codigo: string): Pais | undefined {
  return PAISES.find((p) => p.codigo === codigo);
}
