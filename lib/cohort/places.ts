// Map positions for Nigerian state capitals and large cities, so the learner map can place a dot
// for a city or a state without sending anything to an outside lookup service.
export const STATES: Record<string, [number, number]> = {
  Abia: [5.53, 7.49], Adamawa: [9.21, 12.48], "Akwa Ibom": [5.04, 7.91], Anambra: [6.21, 7.07], Bauchi: [10.31, 9.84],
  Bayelsa: [4.93, 6.27], Benue: [7.73, 8.52], Borno: [11.85, 13.16], "Cross River": [4.96, 8.33], Delta: [6.2, 6.73],
  Ebonyi: [6.32, 8.11], Edo: [6.34, 5.62], Ekiti: [7.62, 5.22], Enugu: [6.46, 7.55], FCT: [9.06, 7.49], Gombe: [10.29, 11.17],
  Imo: [5.48, 7.03], Jigawa: [11.76, 9.34], Kaduna: [10.52, 7.44], Kano: [12, 8.52], Katsina: [12.99, 7.6], Kebbi: [12.45, 4.2],
  Kogi: [7.8, 6.74], Kwara: [8.5, 4.55], Lagos: [6.52, 3.38], Nasarawa: [8.49, 8.52], Niger: [9.61, 6.56], Ogun: [7.15, 3.35],
  Ondo: [7.25, 5.19], Osun: [7.77, 4.56], Oyo: [7.38, 3.94], Plateau: [9.9, 8.86], Rivers: [4.82, 7.03], Sokoto: [13.06, 5.24],
  Taraba: [8.89, 11.36], Yobe: [11.75, 11.97], Zamfara: [12.17, 6.66],
};

export const CITIES: Record<string, [number, number]> = {
  lagos: [6.52, 3.38], ikeja: [6.6, 3.35], lekki: [6.45, 3.48], abuja: [9.06, 7.49], ilorin: [8.5, 4.55], offa: [8.15, 4.72],
  ibadan: [7.38, 3.94], ogbomosho: [8.13, 4.24], kano: [12, 8.52], kaduna: [10.52, 7.44], zaria: [11.08, 7.71],
  "port harcourt": [4.82, 7.03], enugu: [6.46, 7.55], nsukka: [6.86, 7.4], onitsha: [6.15, 6.79], awka: [6.21, 7.07],
  benin: [6.34, 5.62], "benin city": [6.34, 5.62], warri: [5.52, 5.75], asaba: [6.2, 6.73], jos: [9.9, 8.86],
  abeokuta: [7.15, 3.35], akure: [7.25, 5.19], osogbo: [7.77, 4.56], "ile-ife": [7.47, 4.56], "ado-ekiti": [7.62, 5.22],
  owerri: [5.48, 7.03], umuahia: [5.53, 7.49], aba: [5.11, 7.37], calabar: [4.96, 8.33], uyo: [5.04, 7.91],
  makurdi: [7.73, 8.52], lokoja: [7.8, 6.74], minna: [9.61, 6.56], sokoto: [13.06, 5.24], maiduguri: [11.85, 13.16],
  yola: [9.21, 12.48], bauchi: [10.31, 9.84], gombe: [10.29, 11.17], katsina: [12.99, 7.6], lafia: [8.49, 8.52],
  yenagoa: [4.93, 6.27], abakaliki: [6.32, 8.11], jalingo: [8.89, 11.36], damaturu: [11.75, 11.97], dutse: [11.76, 9.34],
  "birnin kebbi": [12.45, 4.2], gusau: [12.17, 6.66],
};

export function placeOf(city: string, state: string): [number, number] | null {
  return CITIES[city.trim().toLowerCase()] ?? STATES[state.trim()] ?? null;
}
