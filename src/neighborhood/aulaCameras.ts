import {
  AULA,
  AULA_SERVICE,
  aulaStageCenter,
  type AulaRegistration,
  type AulaView,
} from "./aulaLayout.ts";
import { serviceConnectionCamera } from "./aulaConnectionLayout.ts";
import { westHallWalkCamera } from "./westHallLayout.ts";

export const aulaCameras = (
  r: AulaRegistration,
  view: AulaView,
  seconds = 0,
) => {
  switch (view) {
    case "west-walk":
    case "west-return":
      return westHallWalkCamera(r, seconds, view === "west-return");
    case "west-hall":
      return {
        eye: [r.width + 1.7, 1.65, 1.0],
        target: [r.width + 1.7, 1.5, 13],
        fov: 74,
      };
    case "west-stairs":
      return {
        eye: [r.width + 1.7, 1.7, 13.3],
        target: [r.width + 1.7, 1.4, 17.4],
        fov: 68,
      };
    case "west-aquarium":
      return {
        eye: [r.width + 2.85, 1.6, 8.6],
        target: [r.width + 0.35, 1.17, 8.6],
        fov: 66,
      };
    case "west-map":
      return { eye: [14.0, 36, 5.5 + 0.001], target: [14.0, 0, 5.5], fov: 48 };
    case "service-walk":
    case "service-return":
      return serviceConnectionCamera(r, seconds, view === "service-return");
    case "service-link-map":
      return {
        eye: [14.0, 22, -3.0 + 0.001],
        target: [14.0, 0, -3.0],
        fov: 48,
      };
    case "service-hall-door":
      return {
        eye: [13.9, 1.45, AULA_SERVICE.corridorDoor.z],
        target: [10.7, 1.05, AULA_SERVICE.corridorDoor.z],
        fov: 78,
      };
    case "kitchen":
      return { eye: [7.65, 1.63, -0.43], target: [7.65, 1.03, -2.9], fov: 84 };
    case "kitchen-map":
      return {
        eye: [8.03, 8.5, -2.12 + 0.001],
        target: [8.03, 0, -2.12],
        fov: 40,
      };
    case "stage":
      return {
        eye: [r.width * 0.52, 1.64, 8.05],
        target: [aulaStageCenter(r), 2.1, 16.3],
        fov: 67,
      };
    case "entrances":
      return { eye: [0.65, 2.25, 8.0], target: [r.width, 1.8, 8.65], fov: 80 };
    case "north":
      return {
        eye: [r.width * 0.48, 2.0, 9.1],
        target: [r.width * 0.52, 1.9, 0.75],
        fov: 73,
      };
    case "service":
      return { eye: [6.05, 1.57, 4.85], target: [6.05, 1.2, -0.12], fov: 69 };
    case "trolley":
      return {
        eye: [r.width - 1.1, 1.3, 7.05],
        target: [r.width - AULA.trolley.wallInset, 0.57, AULA.trolley.z],
        fov: 48,
      };
    case "rack":
      return {
        eye: [6.5, 1.5, 3.8],
        target: [AULA.trayRack.x, 0.86, AULA.trayRack.z],
        fov: 39,
      };
    case "steps":
      return {
        eye: [3.05, 2.0, 13.95],
        target: [aulaStageCenter(r), 0.74, 16.0],
        fov: 52,
      };
    case "balcony":
      return {
        eye: [r.width - 1.0, r.balcony + 1.6, 0.68],
        target: [r.width * 0.4, 1.7, 11.8],
        fov: 77,
      };
    case "map":
      return {
        eye: [r.width / 2, 27, (r.length + AULA_SERVICE.room.back) / 2 + 0.001],
        target: [r.width / 2, 0, (r.length + AULA_SERVICE.room.back) / 2],
        fov: 50,
      };
  }
};
