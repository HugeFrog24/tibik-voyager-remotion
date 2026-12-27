import { SchoolAquariumShot } from "./neighborhood/SchoolAquariumShot";
import { ClawdRigScene } from "./characters/ClawdRigScene";
import { CapeStudentRigScene } from "./characters/CapeStudentRigScene";
import { SchoolClassroomPOVShot } from "./neighborhood/SchoolClassroomPOVShot";
import { SchoolClassroomDoorShot } from "./neighborhood/SchoolClassroomDoorShot";
import { Composition, Folder, Still, type CalculateMetadataFunction } from "remotion";
import { SchoolCoverFacade, SchoolCoverMap, SchoolCoverPortrait, SchoolCoverCollage, SchoolCoverRemix } from "./covers/SchoolCovers";
import { SchoolCoverYellowCollage, SchoolCoverPhotoPrints } from "./covers/SchoolCoverHybrids";
import { SchoolCoverFrogAsset, SchoolCoverFacadeAsset, SchoolCoverStageAsset } from "./covers/SchoolCoverAssets";
import { Movie, type MovieProps } from "./Movie";
import { VoyagerScene, type VoyagerProps } from "./VoyagerScene";
import { FrogRigScene, type FrogRigSceneProps } from "./frog/FrogRigScene";
import { type FrogVoyagerProps } from "./frog/FrogVoyagerScene";
import { FrogVoyagerMotionBlurTimelineScene, FrogVoyagerTimelineScene } from "./frog/FrogVoyagerTimelineScene";
import { FrogVoyagerPortraitSafeAreaScene } from "./frog/FrogVoyagerPortraitSafeAreaScene";
import { VastSpaceStudyScene, type VastSpaceStudyProps } from "./frog/VastSpaceStudyScene";
import { FLIGHT_DURATION } from "./frog/flightPath";
import { HalleNeighborhoodScene } from "./neighborhood/HalleNeighborhoodScene";
import { SchoolGymScene } from "./neighborhood/SchoolGymScene";
import { SchoolGymShot } from "./neighborhood/SchoolGymShot";
import { SchoolSwingShot } from "./neighborhood/SchoolSwingShot";
import { SchoolSportsShot } from "./neighborhood/SchoolSportsShot";
import { SchoolKatharinenCornerShot } from "./neighborhood/SchoolKatharinenCornerShot";
import { SchoolDepartureShot } from "./neighborhood/SchoolDepartureShot";
import { SchoolCourtyardFlybyShot } from "./neighborhood/SchoolCourtyardFlybyShot";
import { SchoolDrumShot } from "./neighborhood/SchoolDrumShot";
import { ClassroomScene } from "./neighborhood/ClassroomScene";
import { AulaScene } from "./neighborhood/AulaScene";
import { SchoolArrivalShot, SchoolEstablishShot, SchoolAfternoonEstablishShot, SchoolMovieTimeline } from "./neighborhood/SchoolMovieTimeline";
import { SchoolAfternoonTimeline } from "./neighborhood/SchoolAfternoonTimeline";
import { SchoolMovieFull } from "./neighborhood/SchoolMovieFull";
import { SchoolAulaShot, SchoolAulaBalconyShot } from "./neighborhood/SchoolAulaShot";
import { SchoolFloorScene } from "./neighborhood/SchoolFloorScene";

type OutputSettings = Pick<
  VoyagerProps,
  "outputWidth" | "outputHeight" | "outputFps"
>;

const outputMetadata = (props: OutputSettings) => {
  const { outputWidth, outputHeight, outputFps } = props;
  if (
    ![outputWidth, outputHeight, outputFps].every(
      (value) => Number.isFinite(value) && value > 0,
    )
  ) {
    throw new Error(
      "Output width, height, and FPS must be positive finite numbers.",
    );
  }
  const fps = outputFps;
  return {
    width: Math.max(2, Math.round(outputWidth / 2) * 2),
    height: Math.max(2, Math.round(outputHeight / 2) * 2),
    fps,
    durationInFrames: Math.ceil(8 * fps),
  };
};

const calculateMetadata: CalculateMetadataFunction<MovieProps> = ({ props }) =>
  outputMetadata(props);

const calculateVoyagerMetadata: CalculateMetadataFunction<VoyagerProps> = ({
  props,
}) => outputMetadata(props);

const calculateFrogMetadata: CalculateMetadataFunction<FrogRigSceneProps> = ({
  props,
}) => outputMetadata(props);

const calculateFrogVoyagerMetadata: CalculateMetadataFunction<FrogVoyagerProps> = ({
  props,
}) => ({ ...outputMetadata(props), durationInFrames: Math.ceil(FLIGHT_DURATION * props.outputFps) });

const calculateVastSpaceMetadata: CalculateMetadataFunction<VastSpaceStudyProps> = ({
  props,
}) => ({ ...outputMetadata(props), durationInFrames: Math.ceil(FLIGHT_DURATION * props.outputFps) });

// Studio saves these presets to source. Keep IDs literal and defaults as inline data.
export const RemotionRoot = () => (
  <>
    <Folder name="Halle">
      <Folder name="Movie">
        <Folder name="Covers">
          <Still id="HalleSchoolCoverFacade" component={SchoolCoverFacade} width={1080} height={1920} />
          <Still id="HalleSchoolCoverMap" component={SchoolCoverMap} width={1080} height={1920} />
          <Still id="HalleSchoolCoverPortrait" component={SchoolCoverPortrait} width={1080} height={1920} />
          <Still id="HalleSchoolCoverCollage" component={SchoolCoverCollage} width={1080} height={1920} />
          <Still id="HalleSchoolCoverRemix" component={SchoolCoverRemix} width={1080} height={1920} />
          <Still id="HalleSchoolCoverYellowCollage" component={SchoolCoverYellowCollage} width={1080} height={1920} />
          <Still id="HalleSchoolCoverPhotoPrints" component={SchoolCoverPhotoPrints} width={1080} height={1920} />
          <Folder name="Assets">
            <Still id="HalleSchoolCoverFrogAsset" component={SchoolCoverFrogAsset} width={1080} height={1440} />
            <Still id="HalleSchoolCoverFacadeAsset" component={SchoolCoverFacadeAsset} width={1600} height={1100} />
            <Still id="HalleSchoolCoverStageAsset" component={SchoolCoverStageAsset} width={1400} height={1300} />
          </Folder>
        </Folder>
        <Folder name="Part-1-Morning">
        <Composition id="HalleSchoolMovie" component={SchoolMovieTimeline} durationInFrames={975} fps={30} width={1080} height={1920} defaultProps={{ showSafeArea: false }} />
        <Composition id="HalleSchoolMovieFull" component={SchoolMovieFull} durationInFrames={2565} fps={30} width={1080} height={1920} defaultProps={{ showSafeArea: false }} />
        <Composition id="HalleSchoolMovieFullSafeArea" component={SchoolMovieFull} durationInFrames={2565} fps={30} width={1080} height={1920} defaultProps={{ showSafeArea: true }} />
        <Composition id="HalleSchoolMovieSafeArea" component={SchoolMovieTimeline} durationInFrames={975} fps={30} width={1080} height={1920} defaultProps={{ showSafeArea: true }} />
        <Folder name="Shots">
          <Composition id="HalleSchoolEstablishShot" component={SchoolEstablishShot} durationInFrames={45} fps={30} width={1080} height={1920} defaultProps={{ showAttribution: true }} />
          <Composition id="HalleSchoolArrivalShot" component={SchoolArrivalShot} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={{ frogScale: 0.27, craneHeight: 4.8, orbitDegrees: 60, showAttribution: true }} />
          <Composition id="HalleSchoolClassroomEastDoorShot" component={SchoolClassroomDoorShot} durationInFrames={90} fps={30} width={1080} height={1920} defaultProps={{ inspection: false, showAttribution: true }} />
          <Composition id="HalleSchoolClassroomPOVShot" component={SchoolClassroomPOVShot} durationInFrames={270} fps={30} width={1080} height={1920} defaultProps={{ showArms: true, playBell: true, showAttribution: true }} />
          <Composition id="HalleSchoolAquariumShot" component={SchoolAquariumShot} durationInFrames={270} fps={30} width={1080} height={1920} defaultProps={{ showAttribution: true }} />
        </Folder>
        </Folder>
        <Folder name="Part-2-Afternoon">
          <Composition id="HalleSchoolMoviePart2" component={SchoolAfternoonTimeline} durationInFrames={1590} fps={30} width={1080} height={1920} defaultProps={{ showSafeArea: false }} />
          <Composition id="HalleSchoolMoviePart2SafeArea" component={SchoolAfternoonTimeline} durationInFrames={1590} fps={30} width={1080} height={1920} defaultProps={{ showSafeArea: true }} />
          <Folder name="Shots">
            <Composition id="HalleSchoolAfternoonEstablishShot" component={SchoolAfternoonEstablishShot} durationInFrames={90} fps={30} width={1080} height={1920} defaultProps={{ showAttribution: true }} />
            <Composition id="HalleSchoolAulaShot" component={SchoolAulaShot} durationInFrames={240} fps={30} width={1080} height={1920} defaultProps={{ showAttribution: true }} />
            <Composition id="HalleSchoolAulaBalconyShot" component={SchoolAulaBalconyShot} durationInFrames={120} fps={30} width={1080} height={1920} defaultProps={{ showAttribution: true }} />
            <Composition id="HalleSchoolGymShot" component={SchoolGymShot} durationInFrames={180} fps={30} width={1080} height={1920} defaultProps={{ showAttribution: true, playBell: true }} />
            <Composition id="HalleSchoolSwingShot" component={SchoolSwingShot} durationInFrames={240} fps={30} width={1080} height={1920} defaultProps={{ showAttribution: true }} />
            <Composition id="HalleSchoolDrumShot" component={SchoolDrumShot} durationInFrames={120} fps={30} width={1080} height={1920} defaultProps={{ showAttribution: true, playDrum: true }} />
            <Composition id="HalleSchoolCourtyardFlybyShot" component={SchoolCourtyardFlybyShot} durationInFrames={150} fps={30} width={1080} height={1920} defaultProps={{ showAttribution: true }} />
            <Composition id="HalleSchoolSportsShot" component={SchoolSportsShot} durationInFrames={150} fps={30} width={1080} height={1920} defaultProps={{ showAttribution: true }} />
            <Composition id="HalleSchoolDepartureShot" component={SchoolDepartureShot} durationInFrames={180} fps={30} width={1080} height={1920} defaultProps={{ showAttribution: true }} />
            <Composition id="HalleSchoolKatharinenCornerShot" component={SchoolKatharinenCornerShot} durationInFrames={150} fps={30} width={1080} height={1920} defaultProps={{ showAttribution: true }} />
          </Folder>
        </Folder>
      </Folder>
      <Composition
        id="HalleNeighborhood"
        component={HalleNeighborhoodScene}
        durationInFrames={720}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ azimuth: -38, altitude: 390, distance: 750, orbit: true, showTrees: true, showLabels: true, focusX: 0, focusZ: 0, targetHeight: 10 }}
      />
      <Folder name="School">
        <Folder name="Exterior">
          <Folder name="Surrounding-streets">
            <Folder name="Northern-background">
              <Composition id="HalleNorthBackgroundMap" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{inspection:{location:"Zerbster Straße, northern background strip",subject:"Formal footpath, worn diagonal shortcut and lawn infill",addressCertainty:"Registered DOP20 and retained OSM axes; July2022 Street View approaches. Tree-hidden edges are interpreted.",title:"Northern background · path and lawn alignment",view:"North-up inspection, original source buildings retained"},azimuth:0,altitude:115,distance:0.1,fieldOfView:32,orbit:false,showTrees:false,showLabels:false,focusX:151,focusZ:-128,targetHeight:8,movieClock:{start:"2022-07-15T13:00:00+02:00",timeScale:0}}} />
              <Composition id="HalleNorthBackgroundPath" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{inspection:{location:"Zerbster Straße, northern background strip",subject:"Formal footpath, worn diagonal shortcut and lawn infill",addressCertainty:"Registered DOP20 and retained OSM axes; July2022 Street View approaches. Tree-hidden edges are interpreted.",title:"Northern background · oblique path review",view:"Shared source terrain, buildings and planting"},azimuth:-128,altitude:32,distance:42,fieldOfView:54,orbit:false,showTrees:true,showLabels:false,focusX:151,focusZ:-128,targetHeight:9,movieClock:{start:"2022-07-15T13:00:00+02:00",timeScale:0}}} />
            </Folder>
            <Folder name="Zscherbener-east-to-Tangermuender">
              <Folder name="Signs-and-fixtures">
                <Composition id="HalleZscherbenerSchoenebeckerSigns" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{
                  inspection: {
                    location: "Schönebecker / Zscherbener Straße",
                    subject: "Paired blue street names, faded priority plate and red-white electrical cabinets",
                    addressCertainty: "July 2022 live Street View in both directions, registered OSM/DOP20/DGM; sizes, offsets and partly obscured details interpreted",
                    title: "Schönebecker / Zscherbener Straße · Street signs and fixtures",
                    view: "Shared code-controlled fixture layer. Central unreadable plate has only its observed plain back; no invented wording. Supersedes earlier deferred-signs metadata.",
                  },
                  azimuth: -135,
                  altitude: 11.5,
                  distance: 16,
                  fieldOfView: 60,
                  orbit: false,
                  showTrees: false,
                  showLabels: false,
                  focusX: -37.5,
                  focusZ: 60.3,
                  targetHeight: 10.5,
                  movieClock: {
                    start: "2022-07-15T13:00:00+02:00",
                    timeScale: 0,
                  },
                }} />
                <Composition id="HalleZscherbenerAmGastronomSigns" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Am Gastronom / Zscherbener Straße","subject":"Calmed area, dead-end plate and corrected northeast lamp support","addressCertainty":"July 2022 live Street View in both directions, registered OSM/DOP20/DGM; sizes, offsets and partly obscured details interpreted","title":"Am Gastronom / Zscherbener Straße · Street signs and fixtures","view":"Shared code-controlled fixture layer. Central unreadable plate has only its observed plain back; no invented wording. Supersedes earlier deferred-signs metadata."},"azimuth":40,"altitude":11.3,"distance":15,"fieldOfView":65,"orbit":false,"showTrees":false,"showLabels":false,"focusX":-61,"focusZ":44,"targetHeight":10.5,"movieClock":{"start":"2022-07-15T13:00:00+02:00","timeScale":0}}} />
                <Composition id="HalleZscherbenerTangermuenderSigns" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{
                  inspection: {
                    location: "Tangermünder / Zscherbener Straße",
                    subject: "East-approach priority plate, junction names and opposite-lane white cross",
                    addressCertainty: "July 2022 live Street View in both directions, registered OSM/DOP20/DGM; sizes, offsets and partly obscured details interpreted",
                    title: "Tangermünder / Zscherbener Straße · Street signs and fixtures",
                    view: "Shared code-controlled fixture layer. Central unreadable plate has only its observed plain back; no invented wording. Supersedes earlier deferred-signs metadata.",
                  },
                  azimuth: 45,
                  altitude: 11.5,
                  distance: 9,
                  fieldOfView: 54,
                  orbit: false,
                  showTrees: false,
                  showLabels: false,
                  focusX: 193.3,
                  focusZ: 29.3,
                  targetHeight: 11,
                  movieClock: {
                    start: "2022-07-15T13:00:00+02:00",
                    timeScale: 0,
                  },
                }} />
                <Composition id="HalleZscherbenerTangermuenderApproach" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Tangermünder Straße toward Zscherbener Straße","subject":"Southbound yield approach, 30-zone back and junction clearances","addressCertainty":"July 2022 live Street View in both directions, registered OSM/DOP20/DGM; sizes, offsets and partly obscured details interpreted","title":"Tangermünder Straße toward Zscherbener Straße · Street signs and fixtures","view":"Shared code-controlled fixture layer. Central unreadable plate has only its observed plain back; no invented wording. Supersedes earlier deferred-signs metadata."},"azimuth":180,"altitude":11.3,"distance":21,"fieldOfView":64,"orbit":false,"showTrees":false,"showLabels":false,"focusX":201,"focusZ":24,"targetHeight":10.6,"movieClock":{"start":"2022-07-15T13:00:00+02:00","timeScale":0}}} />
                <Composition id="HalleZscherbenerSchoolWarningSigns" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Zscherbener Straße, west of Tangermünder junction","subject":"Children warning and no-stopping plates on the existing curved-arm lantern","addressCertainty":"July 2022 live Street View in both directions, registered OSM/DOP20/DGM; sizes, offsets and partly obscured details interpreted","title":"Zscherbener Straße, west of Tangermünder junction · Street signs and fixtures","view":"Shared code-controlled fixture layer. Central unreadable plate has only its observed plain back; no invented wording. Supersedes earlier deferred-signs metadata."},"azimuth":100,"altitude":11,"distance":13,"fieldOfView":52,"orbit":false,"showTrees":false,"showLabels":false,"focusX":171,"focusZ":34,"targetHeight":11,"movieClock":{"start":"2022-07-15T13:00:00+02:00","timeScale":0}}} />
              </Folder>
              <Composition id="HalleResidentialForecourtMap" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Zscherbener residential row south of the school","subject":"Concrete parking/service aisle, herringbone entries, planted buffer and observed fixtures","addressCertainty":"DOP20 pixel registration plus three July 2022 Street View positions; image interpretation, not a finished-ground survey","title":"Southern residential frontage","view":"Original shared vehicle geometry; representative occupancy and colors. Completed facades retained."},"orbit":false,"showTrees":false,"showLabels":false,"movieClock":{"start":"2022-07-15T13:00:00+02:00","timeScale":0},"azimuth":0,"altitude":136,"distance":0.1,"fieldOfView":32,"focusX":111,"focusZ":62,"targetHeight":8.5}} />
              <Composition id="HalleResidentialForecourtStreet" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Zscherbener residential row south of the school","subject":"Concrete parking/service aisle, herringbone entries, planted buffer and observed fixtures","addressCertainty":"DOP20 pixel registration plus three July 2022 Street View positions; image interpretation, not a finished-ground survey","title":"Southern residential frontage","view":"Original shared vehicle geometry; representative occupancy and colors. Completed facades retained."},"orbit":false,"showTrees":false,"showLabels":false,"movieClock":{"start":"2022-07-15T13:00:00+02:00","timeScale":0},"azimuth":90,"altitude":11.2,"distance":47,"fieldOfView":70,"focusX":100,"focusZ":65,"targetHeight":10.8}} />
              <Composition id="HalleZscherbenerEastStreetMap" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={2880} height={1080} defaultProps={{"inspection":{"location":"Zscherbener Str., Am Gastronom junction through zebra to eastern school perimeter / Tangermuender Str.","subject":"North-up inspection of carriageway, sidewalks and source-fit junction mouths","addressCertainty":"Retained OSM/DGM/DOP20 and July 2022 live Street View; dimensions and obscured details interpreted","title":"Zscherbener Str. east · Surface and junction plan","view":"Generated street layer; existing facade/cellar/zebra geometry retained; further street signs and signposts deferred"},"azimuth":0,"altitude":210,"distance":0.1,"fieldOfView":32,"orbit":false,"showTrees":false,"showLabels":false,"focusX":69,"focusZ":49,"targetHeight":8.5,"movieClock":{"start":"2022-07-15T13:00:00+02:00","timeScale":0}}} />
              <Composition id="HalleZscherbenerEastStreet" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={2880} height={1080} defaultProps={{"inspection":{"location":"Zscherbener Str., Am Gastronom junction through zebra to eastern school perimeter / Tangermuender Str.","subject":"Main street, southern access fork and lighting continuation","addressCertainty":"Retained OSM/DGM/DOP20 and July 2022 live Street View; dimensions and obscured details interpreted","title":"Zscherbener Str. east · Street continuation overview","view":"Generated street layer; existing facade/cellar/zebra geometry retained; further street signs and signposts deferred"},"azimuth":0,"altitude":95,"distance":100,"fieldOfView":52,"orbit":false,"showTrees":true,"showLabels":false,"focusX":69,"focusZ":49,"targetHeight":10,"movieClock":{"start":"2022-07-15T13:00:00+02:00","timeScale":0}}} />
              <Composition id="HalleZscherbenerZebraStreet" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Zscherbener Str., Am Gastronom junction through zebra to eastern school perimeter / Tangermuender Str.","subject":"Retained seven-stripe zebra, approach paint and lowered curb connections","addressCertainty":"Retained OSM/DGM/DOP20 and July 2022 live Street View; dimensions and obscured details interpreted","title":"Zscherbener Str. east · Zebra and surface tie-in","view":"Generated street layer; existing facade/cellar/zebra geometry retained; further street signs and signposts deferred"},"azimuth":-100,"altitude":16,"distance":29,"fieldOfView":64,"orbit":false,"showTrees":true,"showLabels":false,"focusX":-22,"focusZ":54,"targetHeight":10.4,"movieClock":{"start":"2022-07-15T13:00:00+02:00","timeScale":0}}} />
              <Composition id="HalleZscherbenerAccessJunctions" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Zscherbener Str., Am Gastronom junction through zebra to eastern school perimeter / Tangermuender Str.","subject":"Curved access mouths, sidewalk returns and adjoining frontage lane","addressCertainty":"Retained OSM/DGM/DOP20 and July 2022 live Street View; dimensions and obscured details interpreted","title":"Zscherbener Str. east · Southern access junctions","view":"Generated street layer; existing facade/cellar/zebra geometry retained; further street signs and signposts deferred"},"azimuth":135,"altitude":30,"distance":35,"fieldOfView":62,"orbit":false,"showTrees":false,"showLabels":false,"focusX":24,"focusZ":56,"targetHeight":8.6,"movieClock":{"start":"2022-07-15T13:00:00+02:00","timeScale":0}}} />
              <Composition id="HalleZscherbenerTangermuenderJunction" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Zscherbener Str., Am Gastronom junction through zebra to eastern school perimeter / Tangermuender Str.","subject":"Eastern property-edge junction mouth, priority dashes and sidewalk returns","addressCertainty":"Retained OSM/DGM/DOP20 and July 2022 live Street View; dimensions and obscured details interpreted","title":"Zscherbener Str. east · Tangermuender junction","view":"Generated street layer; existing facade/cellar/zebra geometry retained; further street signs and signposts deferred"},"azimuth":110,"altitude":22,"distance":32,"fieldOfView":62,"orbit":false,"showTrees":false,"showLabels":false,"focusX":199,"focusZ":30,"targetHeight":9.2,"movieClock":{"start":"2022-07-15T13:00:00+02:00","timeScale":0}}} />
              <Composition id="HalleZscherbenerEastStreetLevel" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Zscherbener Str. east of the school zebra, looking toward Tangermuender Str.","subject":"Street-level match of carriageway, slab sidewalks, repairs and curbside lanterns","addressCertainty":"Registered OSM/DGM/DOP20 and July 2022 live Street View; dimensions and hidden details interpreted","title":"Zscherbener Str. east · Eye-level street inspection","view":"New surfaces and original neighborhood share one ThreeCanvas; street signs and signposts deferred"},"azimuth":-84,"altitude":10.8,"distance":42,"fieldOfView":70,"orbit":false,"showTrees":true,"showLabels":false,"focusX":85,"focusZ":48,"targetHeight":10,"movieClock":{"start":"2022-07-15T13:00:00+02:00","timeScale":0}}} />
              <Composition id="HalleZscherbenerEastStreetNight" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Zscherbener Str., Am Gastronom junction through zebra to eastern school perimeter / Tangermuender Str.","subject":"Additional curved-arm lanterns and interpreted diffuse night pools","addressCertainty":"Retained OSM/DGM/DOP20 and July 2022 live Street View; dimensions and obscured details interpreted","title":"Zscherbener Str. east · Lantern continuation at blue hour","view":"Generated street layer; existing facade/cellar/zebra geometry retained; further street signs and signposts deferred"},"azimuth":-80,"altitude":15.2,"distance":50,"fieldOfView":60,"orbit":false,"showTrees":true,"showLabels":false,"focusX":88,"focusZ":47,"targetHeight":11.2,"movieClock":{"start":"2022-07-15T22:00:00+02:00","timeScale":0}}} />
            </Folder>
          </Folder>
          <Folder name="Overview">
            <Composition
              id="HalleSchoolRoofs"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: -140, altitude: 66, distance: 82, orbit: true, showTrees: true, showLabels: false, focusX: 18, focusZ: -2, targetHeight: 12 }}
            />
            <Composition
              id="HalleSchoolCourtyards"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: 35, altitude: 45, distance: 60, orbit: true, showTrees: true, showLabels: false, focusX: 18, focusZ: -2, targetHeight: 12 }}
            />
          </Folder>
          <Folder name="North-facade">
            <Composition
              id="HalleSchoolNorth"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: 179, altitude: 14.2, distance: 45, orbit: false, showTrees: true, showLabels: false, focusX: 9.03, focusZ: -27, targetHeight: 12.1 }}
            />
            <Composition
              id="HalleSchoolEntrance"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: 179.5, altitude: 12.9, distance: 25.5, orbit: false, showTrees: true, showLabels: false, focusX: 9.03, focusZ: -27.5, targetHeight: 12.4 }}
            />
            <Composition
              id="HalleSchoolNorthAlternativeEntrance"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: 178, altitude: 10.4, distance: 12, orbit: false, showTrees: false, showLabels: false, focusX: 36, focusZ: -29.94, targetHeight: 10.3 }}
            />
            <Composition
              id="HalleSchoolForecourt"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: 150, altitude: 25, distance: 24, orbit: false, showTrees: true, showLabels: false, focusX: 9.03, focusZ: -34, targetHeight: 8.35 }}
            />
            <Composition
              id="HalleSchoolNorthPlanting"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: 178, altitude: 17, distance: 40, fieldOfView: 54, orbit: false, showTrees: true, showLabels: false, focusX: 14, focusZ: -30, targetHeight: 11 }}
            />
            <Composition
              id="HalleSchoolNorthSideAccess"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: -165, altitude: 20, distance: 19, orbit: false, showTrees: false, showLabels: false, focusX: -11.2, focusZ: -23.8, targetHeight: 8.6 }}
            />
            <Composition
              id="HalleSchoolNorthUtilities"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: 145, altitude: 11.5, distance: 12, orbit: false, showTrees: true, showLabels: false, focusX: -20.1, focusZ: -34.9, targetHeight: 9.5 }}
            />
          </Folder>
          <Folder name="East-facade">
            <Composition
              id="HalleSchoolEast"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: 88, altitude: 27, distance: 57, orbit: false, showTrees: false, showLabels: false, focusX: 40, focusZ: -1.5, targetHeight: 12.5 }}
            />
            <Composition
              id="HalleSchoolEastEntrance"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: 75, altitude: 11.7, distance: 15, orbit: false, showTrees: false, showLabels: false, focusX: 51, focusZ: -10.6, targetHeight: 9.5 }}
            />
          </Folder>
          <Folder name="South-facade">
            <Composition
              id="HalleSchoolSouth"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: -1.6, altitude: 58, distance: 65, orbit: false, showTrees: false, showLabels: false, focusX: 19.5, focusZ: 2, targetHeight: 12.3 }}
            />
            <Composition
              id="HalleSchoolSouthEntrance"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: -1.6, altitude: 10.6, distance: 14, orbit: false, showTrees: false, showLabels: false, focusX: 19.5, focusZ: 25.5, targetHeight: 10.4 }}
            />
            <Composition id="HalleClassroomExterior" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
              defaultProps={{azimuth:1.6054,altitude:16.05,distance:7,orbit:false,showTrees:false,showLabels:false,focusX:13.6,focusZ:6.96,targetHeight:15.939,fieldOfView:48}} />
          </Folder>
          <Folder name="West-facade">
            <Composition
              id="HalleSchoolWest"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: -88.4, altitude: 49, distance: 65, orbit: false, showTrees: false, showLabels: false, focusX: 0, focusZ: -1, targetHeight: 12.5 }}
            />
            <Composition
              id="HalleSchoolWestEntrance"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: -88.55, altitude: 10.2, distance: 9, orbit: false, showTrees: false, showLabels: false, focusX: -0.63, focusZ: 13.06, targetHeight: 10.8 }}
            />
            <Composition
              id="HalleSchoolAula"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: -88.4, altitude: 22, distance: 28, orbit: false, showTrees: false, showLabels: false, focusX: -15, focusZ: -9, targetHeight: 12.8 }}
            />
            <Composition
              id="HalleSchoolAulaCellar"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: 0, altitude: 20.5, distance: 12, orbit: false, showTrees: false, showLabels: false, focusX: -15.7, focusZ: 2.8, targetHeight: 8.8 }}
            />
            <Composition
              id="HalleSchoolWestVan"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: -130, altitude: 12.5, distance: 11, orbit: false, showTrees: false, showLabels: false, focusX: -4.4, focusZ: 17.5, targetHeight: 9.6 }}
            />
            <Composition id="HalleSchoolWestVanFront" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"azimuth":140,"altitude":10,"distance":2,"fieldOfView":68,"targetHeight":9.2,"focusX":-2.2,"focusZ":17.5,"orbit":false,"showTrees":false,"showLabels":false,"inspection":{"location":"School west entrance apron, Oebisfelder Weg 2","subject":"Lower-roof red Transit: front lamps, wipers and mirrors","title":"Lower-roof red Transit: front lamps, wipers and mirrors","addressCertainty":"User-requested lower red body, guided by Ford 2007 MWB low-roof dimension drawing. Exact photographed trim remains unconfirmed. Parking/axles/wheels unchanged.","view":"Lower-roof red Transit: front lamps, wipers and mirrors"}}} />
            <Composition id="HalleSchoolWestVanSide" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"azimuth":180,"altitude":9.35,"distance":3.8,"fieldOfView":55,"targetHeight":9.35,"focusX":-4.4,"focusZ":17.5,"orbit":false,"showTrees":false,"showLabels":false,"inspection":{"location":"School west entrance apron, Oebisfelder Weg 2","subject":"Red Transit: low-roof silhouette and unchanged wheels","title":"Red Transit: low-roof silhouette and unchanged wheels","addressCertainty":"User-requested lower red body, guided by Ford 2007 MWB low-roof dimension drawing. Exact photographed trim remains unconfirmed. Parking/axles/wheels unchanged.","view":"Red Transit: low-roof silhouette and unchanged wheels"}}} />
            <Composition
              id="HalleSchoolWestGrounds"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: -100, altitude: 43, distance: 74, orbit: false, showTrees: false, showLabels: false, focusX: -29, focusZ: 6.5, targetHeight: 8.5 }}
            />
            <Composition
              id="HalleSchoolWestYardDetail"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: 90, altitude: 12.0, distance: 16, fieldOfView: 67, orbit: false, showTrees: true, showLabels: false, focusX: -18, focusZ: 13.5, targetHeight: 8.9 }}
            />
          </Folder>
          <Folder name="Courtyards">
            <Composition
              id="HalleSchoolCourtyardEntrance"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: 90, altitude: 10.4, distance: 8.2, orbit: false, showTrees: false, showLabels: false, focusX: 2.34, focusZ: -10.9, targetHeight: 9.7 }}
            />
          </Folder>
          <Folder name="Grounds">
            <Folder name="North-parking-Oebisfelder-Weg">
              <Composition id="HalleSchoolNorthParking" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"azimuth":0,"altitude":58,"distance":78,"fieldOfView":58,"focusX":56,"focusZ":-47,"targetHeight":8.8,"orbit":false,"showTrees":true,"showLabels":false,"inspection":{"location":"North side of Oebisfelder Weg 2 school, Oebisfelder Weg approach","subject":"North parking overview","title":"North parking overview","addressCertainty":"DOP20 footprint interpretation corroborated by navigated July 2022 Street View. Representative vehicle models, colours and fictional plates; not a staff census. Source edges/centres are approximate.","view":"North parking overview"}}} />
              <Composition id="HalleSchoolNorthParkingMap" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"azimuth":0,"altitude":106,"distance":0.1,"fieldOfView":48,"focusX":56,"focusZ":-47,"targetHeight":8.1,"orbit":false,"showTrees":true,"showLabels":false,"inspection":{"location":"North side of Oebisfelder Weg 2 school, Oebisfelder Weg approach","subject":"North-up source-registered parking layout","title":"North-up source-registered parking layout","addressCertainty":"DOP20 footprint interpretation corroborated by navigated July 2022 Street View. Representative vehicle models, colours and fictional plates; not a staff census. Source edges/centres are approximate.","view":"North-up source-registered parking layout"}}} />
              <Composition id="HalleNorthParkingAudi" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"azimuth":145,"altitude":10.6,"distance":7,"fieldOfView":48,"focusX":5,"focusZ":-49.4,"targetHeight":8.9,"orbit":false,"showTrees":true,"showLabels":false,"inspection":{"location":"North side of Oebisfelder Weg 2 school, Oebisfelder Weg approach","subject":"Audi-class hatchback front and glazing","title":"Audi-class hatchback front and glazing","addressCertainty":"DOP20 footprint interpretation corroborated by navigated July 2022 Street View. Representative vehicle models, colours and fictional plates; not a staff census. Source edges/centres are approximate.","view":"Audi-class hatchback front and glazing"}}} />
              <Composition id="HalleNorthParkingBMW" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"azimuth":-110,"altitude":10.5,"distance":7,"fieldOfView":48,"focusX":62.3,"focusZ":-48.1,"targetHeight":8.9,"orbit":false,"showTrees":true,"showLabels":false,"inspection":{"location":"North side of Oebisfelder Weg 2 school, Oebisfelder Weg approach","subject":"BMW-class saloon front and glazing","title":"BMW-class saloon front and glazing","addressCertainty":"DOP20 footprint interpretation corroborated by navigated July 2022 Street View. Representative vehicle models, colours and fictional plates; not a staff census. Source edges/centres are approximate.","view":"BMW-class saloon front and glazing"}}} />
              <Composition id="HalleNorthParkingNissanRear" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"azimuth":-60,"altitude":10.6,"distance":7,"fieldOfView":48,"focusX":74.1,"focusZ":-48.2,"targetHeight":8.9,"orbit":false,"showTrees":true,"showLabels":false,"inspection":{"location":"North side of Oebisfelder Weg 2 school, Oebisfelder Weg approach","subject":"Nissan-class SUV rear lights and fittings","title":"Nissan-class SUV rear lights and fittings","addressCertainty":"DOP20 footprint interpretation corroborated by navigated July 2022 Street View. Representative vehicle models, colours and fictional plates; not a staff census. Source edges/centres are approximate.","view":"Nissan-class SUV rear lights and fittings"}}} />
              <Composition id="HalleNorthParkingCityCar" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"azimuth":145,"altitude":10.3,"distance":6,"fieldOfView":48,"focusX":-5.5,"focusZ":-49.3,"targetHeight":8.9,"orbit":false,"showTrees":true,"showLabels":false,"inspection":{"location":"North side of Oebisfelder Weg 2 school, Oebisfelder Weg approach","subject":"Small city hatchback front","title":"Small city hatchback front","addressCertainty":"DOP20 footprint interpretation corroborated by navigated July 2022 Street View. Representative vehicle models, colours and fictional plates; not a staff census. Source edges/centres are approximate.","view":"Small city hatchback front"}}} />
              <Composition id="HalleNorthParkingShuttle" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"azimuth":145,"altitude":11.4,"distance":8,"fieldOfView":48,"focusX":9.3,"focusZ":-49.7,"targetHeight":9.2,"orbit":false,"showTrees":true,"showLabels":false,"inspection":{"location":"North side of Oebisfelder Weg 2 school, Oebisfelder Weg approach","subject":"Medium-roof shuttle van","title":"Medium-roof shuttle van","addressCertainty":"DOP20 footprint interpretation corroborated by navigated July 2022 Street View. Representative vehicle models, colours and fictional plates; not a staff census. Source edges/centres are approximate.","view":"Medium-roof shuttle van"}}} />
              <Composition id="HalleNorthParkingEstateRear" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"azimuth":-60,"altitude":10.6,"distance":7,"fieldOfView":48,"focusX":102.1,"focusZ":-49,"targetHeight":8.9,"orbit":false,"showTrees":true,"showLabels":false,"inspection":{"location":"North side of Oebisfelder Weg 2 school, Oebisfelder Weg approach","subject":"Estate rear glazing, wiper and fittings","title":"Estate rear glazing, wiper and fittings","addressCertainty":"DOP20 footprint interpretation corroborated by navigated July 2022 Street View. Representative vehicle models, colours and fictional plates; not a staff census. Source edges/centres are approximate.","view":"Estate rear glazing, wiper and fittings"}}} />
            </Folder>
            <Folder name="North-landscape-and-campus-lawns">
              <Composition id="HalleZerbsterLandscape" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"azimuth":0,"altitude":110,"distance":135,"fieldOfView":57,"focusX":79,"focusZ":-94,"targetHeight":12,"orbit":false,"showTrees":true,"showLabels":false,"inspection":{"location":"Zerbster Strasse / Oebisfelder Weg and Oebisfelder Weg 2 school grounds","subject":"Zerbster Strasse north of the school: canopy belts and open lawns","title":"Zerbster Strasse north of the school: canopy belts and open lawns","addressCertainty":"Retained DOP20/DGM/DOM registration; canopy centres and shaded lawn edges are interpreted. New shrub distribution is synthesized; cover positions are approximate satellite interpretations.","view":"Zerbster Strasse north of the school: canopy belts and open lawns"}}} />
              <Composition id="HalleZerbsterLandscapeMap" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"azimuth":0,"altitude":180,"distance":0.1,"fieldOfView":46,"focusX":84,"focusZ":-96,"targetHeight":8.1,"orbit":false,"showTrees":true,"showLabels":false,"inspection":{"location":"Zerbster Strasse / Oebisfelder Weg and Oebisfelder Weg 2 school grounds","subject":"North-up DOP20-registered northern planting inspection","title":"North-up DOP20-registered northern planting inspection","addressCertainty":"Retained DOP20/DGM/DOM registration; canopy centres and shaded lawn edges are interpreted. New shrub distribution is synthesized; cover positions are approximate satellite interpretations.","view":"North-up DOP20-registered northern planting inspection"}}} />
              <Composition id="HalleCampusLawnsMap" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1440} defaultProps={{"azimuth":0,"altitude":196,"distance":0.1,"fieldOfView":43,"focusX":26,"focusZ":1,"targetHeight":8.1,"orbit":false,"showTrees":true,"showLabels":false,"inspection":{"location":"Zerbster Strasse / Oebisfelder Weg and Oebisfelder Weg 2 school grounds","subject":"Campus lawn infill with preserved paths, play and sports footprints","title":"Campus lawn infill with preserved paths, play and sports footprints","addressCertainty":"Retained DOP20/DGM/DOM registration; canopy centres and shaded lawn edges are interpreted. New shrub distribution is synthesized; cover positions are approximate satellite interpretations.","view":"Campus lawn infill with preserved paths, play and sports footprints"}}} />
              <Composition id="HalleCampusTrackCovers" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"azimuth":145,"altitude":13.8,"distance":6,"fieldOfView":48,"focusX":58.5,"focusZ":28.8,"targetHeight":8.0,"orbit":false,"showTrees":true,"showLabels":false,"inspection":{"location":"Zerbster Strasse / Oebisfelder Weg and Oebisfelder Weg 2 school grounds","subject":"Two interpreted round service covers southwest of the running track","title":"Two interpreted round service covers southwest of the running track","addressCertainty":"Retained DOP20/DGM/DOM registration; canopy centres and shaded lawn edges are interpreted. New shrub distribution is synthesized; cover positions are approximate satellite interpretations.","view":"Two interpreted round service covers southwest of the running track"}}} />
              <Composition id="HalleNorthApproachCover" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"azimuth":90,"altitude":12.8,"distance":6,"fieldOfView":48,"focusX":23.8,"focusZ":-39.25,"targetHeight":8.1,"orbit":false,"showTrees":true,"showLabels":false,"inspection":{"location":"Zerbster Strasse / Oebisfelder Weg and Oebisfelder Weg 2 school grounds","subject":"Additional round cover on the north entrance sidewalk","title":"Additional round cover on the north entrance sidewalk","addressCertainty":"Retained DOP20/DGM/DOM registration; canopy centres and shaded lawn edges are interpreted. New shrub distribution is synthesized; cover positions are approximate satellite interpretations.","view":"Additional round cover on the north entrance sidewalk"}}} />
            </Folder>
            <Folder name="Hundewiese-east-of-sports">
              <Composition id="HalleHundewiese" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Hundewiese: separate fenced grass field east of the school sports field","subject":"Dense woodland and shrub overview","addressCertainty":"Retained fence way 203934727 and original DGM; new planting composition requested by the user, not an as-built tree census","title":"Hundewiese · Dense woodland and shrub overview","view":"Dense layered planting within the existing fence. Nearby canopy heights inform the new trees; flowers and shrubs are deterministic original designs."},"azimuth":35,"altitude":50,"distance":77,"fieldOfView":57,"orbit":false,"showTrees":true,"showLabels":false,"focusX":151,"focusZ":-2,"targetHeight":10.5}} />
              <Composition id="HalleHundewieseMap" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1440} defaultProps={{"inspection":{"location":"Hundewiese: separate fenced grass field east of the school sports field","subject":"North-up inspection of the full separate fenced planting area","addressCertainty":"Retained fence way 203934727 and original DGM; new planting composition requested by the user, not an as-built tree census","title":"Hundewiese · North-up inspection of the full separate fenced planting area","view":"Dense layered planting within the existing fence. Nearby canopy heights inform the new trees; flowers and shrubs are deterministic original designs."},"azimuth":0,"altitude":145,"distance":0.1,"fieldOfView":34,"orbit":false,"showTrees":true,"showLabels":false,"focusX":149,"focusZ":-1,"targetHeight":8.1}} />
              <Composition id="HalleHundewieseFlowers" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Hundewiese: separate fenced grass field east of the school sports field","subject":"Wind-driven wildflower drifts, four flower forms and varied heights/colors","addressCertainty":"Retained fence way 203934727 and original DGM; new planting composition requested by the user, not an as-built tree census","title":"Hundewiese · Wind-driven wildflower drifts, four flower forms and varied heights/colors","view":"Dense layered planting within the existing fence. Nearby canopy heights inform the new trees; flowers and shrubs are deterministic original designs."},"azimuth":42,"altitude":9.3,"distance":5.4,"fieldOfView":54,"orbit":false,"showTrees":true,"showLabels":false,"focusX":157.5,"focusZ":23.8,"targetHeight":8.55}} />
            </Folder>
            <Folder name="Sports-field">
              <Composition
                id="HalleSchoolSports"
                component={HalleNeighborhoodScene}
                durationInFrames={720}
                fps={30}
                width={1920}
                height={1080}
                defaultProps={{ azimuth: 125, altitude: 26, distance: 33, orbit: false, showTrees: false, showLabels: false, focusX: 74.4, focusZ: -8.5, targetHeight: 8.6 }}
              />
              <Composition id="HalleSchoolRunningTrack" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1080} height={1440}
                defaultProps={{azimuth:0,altitude:120,distance:1,fieldOfView:44,orbit:false,showTrees:false,showLabels:false,focusX:84.1,focusZ:1.65,targetHeight:8.5}} />
              <Composition
                id="HalleSchoolSportsTable"
                component={HalleNeighborhoodScene}
                durationInFrames={720}
                fps={30}
                width={1920}
                height={1080}
                defaultProps={{ azimuth: 110, altitude: 14, distance: 12, orbit: false, showTrees: false, showLabels: false, focusX: 70.7, focusZ: 2.8, targetHeight: 8.9 }}
              />
              <Composition id="HalleSchoolTrampoline" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{azimuth:-25,altitude:12,distance:11,fieldOfView:48,orbit:false,showTrees:false,showTrampolineTrees:true,showLabels:false,focusX:99.2,focusZ:-2.1,targetHeight:8.5}} />
              <Composition
                id="HalleSchoolSportsCorner"
                component={HalleNeighborhoodScene}
                durationInFrames={720}
                fps={30}
                width={1920}
                height={1080}
                defaultProps={{ azimuth: 105, altitude: 12.4, distance: 11.5, orbit: false, showTrees: false, showLabels: false, focusX: 50, focusZ: -26.1, targetHeight: 9.1 }}
              />
              <Composition id="HalleSchoolSportsTrees" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{azimuth:35,altitude:27,distance:37,fieldOfView:48,orbit:false,showTrees:true,showLabels:false,focusX:94,focusZ:2,targetHeight:11}} />
            </Folder>
            <Folder name="Gardens-and-playgrounds">
              <Composition
                id="HalleSchoolApronGarden"
                component={HalleNeighborhoodScene}
                durationInFrames={720}
                fps={30}
                width={1920}
                height={1080}
                defaultProps={{ azimuth: -120, altitude: 13, distance: 14, orbit: false, showTrees: false, showLabels: false, focusX: -10.85, focusZ: 22.9, targetHeight: 10.5 }}
              />
              <Composition
                id="HalleSchoolBalancePlayground"
                component={HalleNeighborhoodScene}
                durationInFrames={720}
                fps={30}
                width={1920}
                height={1080}
                defaultProps={{ azimuth: -55, altitude: 15, distance: 16, orbit: false, showTrees: true, showLabels: false, focusX: 28.2, focusZ: 31.8, targetHeight: 9.3 }}
              />
              <Composition
                id="HalleSchoolPlayHills"
                component={HalleNeighborhoodScene}
                durationInFrames={720}
                fps={30}
                width={1920}
                height={1080}
                defaultProps={{ azimuth: -18, altitude: 13.9, distance: 22, orbit: false, showTrees: false, showLabels: false, focusX: 46, focusZ: 32, targetHeight: 9.0 }}
              />
              <Composition
                id="HalleSchoolYardPaint"
                component={HalleNeighborhoodScene}
                durationInFrames={720}
                fps={30}
                width={1920}
                height={1080}
                defaultProps={{ azimuth: -90, altitude: 30, distance: 12, orbit: false, showTrees: false, showLabels: false, focusX: -27.4, focusZ: 20, targetHeight: 8.5 }}
              />
              <Composition
                id="HalleSchoolFanBench"
                component={HalleNeighborhoodScene}
                durationInFrames={720}
                fps={30}
                width={1920}
                height={1080}
                defaultProps={{ azimuth: -45, altitude: 12.6, distance: 9, orbit: false, showTrees: false, showLabels: false, focusX: -12.9, focusZ: 3.1, targetHeight: 8.9 }}
              />
              <Composition
                id="HalleSchoolBenchGrove"
                component={HalleNeighborhoodScene}
                durationInFrames={720}
                fps={30}
                width={1920}
                height={1080}
                defaultProps={{ azimuth: -90, altitude: 10.5, distance: 14, fieldOfView: 55, orbit: false, showTrees: false, showLabels: false, focusX: 11.5, focusZ: 33.2, targetHeight: 9.6 }}
              />
              <Composition
                id="HalleSchoolGroundBells"
                component={HalleNeighborhoodScene}
                durationInFrames={720}
                fps={30}
                width={1920}
                height={1080}
                defaultProps={{ azimuth: -120, altitude: 16.5, distance: 14, orbit: false, showTrees: false, showLabels: false, focusX: -8.8, focusZ: 31.8, targetHeight: 8.8 }}
              />
              <Composition
                id="HalleSchoolNestSwing"
                component={HalleNeighborhoodScene}
                durationInFrames={720}
                fps={30}
                width={1920}
                height={1080}
                defaultProps={{ azimuth: -140, altitude: 13.5, distance: 10, orbit: false, showTrees: false, showLabels: false, focusX: -25.7, focusZ: 41.4, targetHeight: 9.7 }}
              />
              <Composition
                id="HalleSchoolPlayground"
                component={HalleNeighborhoodScene}
                durationInFrames={720}
                fps={30}
                width={1920}
                height={1080}
                defaultProps={{ azimuth: -155, altitude: 13.4, distance: 14, orbit: false, showTrees: false, showLabels: false, focusX: -44, focusZ: 16.9, targetHeight: 10.1 }}
              />
            </Folder>
            <Folder name="Perimeter">
              <Composition
                id="HalleSchoolPerimeter"
                component={HalleNeighborhoodScene}
                durationInFrames={720}
                fps={30}
                width={1920}
                height={1080}
                defaultProps={{ azimuth: -8, altitude: 160, distance: 20, fieldOfView: 58, orbit: false, showTrees: false, showLabels: false, focusX: 64, focusZ: 2, targetHeight: 8.5 }}
              />
              <Composition
                id="HalleSchoolFenceDetail"
                component={HalleNeighborhoodScene}
                durationInFrames={720}
                fps={30}
                width={1920}
                height={1080}
                defaultProps={{ azimuth: -125, altitude: 9.9, distance: 7, fieldOfView: 52, orbit: false, showTrees: false, showLabels: false, focusX: -42, focusZ: -35.1, targetHeight: 9.0 }}
              />
              <Composition
                id="HalleSchoolSouthGate"
                component={HalleNeighborhoodScene}
                durationInFrames={720}
                fps={30}
                width={1920}
                height={1080}
                defaultProps={{ azimuth: 0, altitude: 10.4, distance: 12, fieldOfView: 62, orbit: false, showTrees: true, showLabels: false, focusX: -22.2, focusZ: 45.1, targetHeight: 9.7 }}
              />
              <Composition
                id="HalleSchoolZebraCrossing"
                component={HalleNeighborhoodScene}
                durationInFrames={720}
                fps={30}
                width={1920}
                height={1080}
                defaultProps={{ azimuth: -88, altitude: 11.6, distance: 19, fieldOfView: 52, orbit: false, showTrees: false, showLabels: false, focusX: -22.1, focusZ: 53.9, targetHeight: 10.6 }}
              />
            </Folder>
          </Folder>
          <Folder name="Lighting-and-sound">
            <Composition
              id="HalleSchoolSunPosition"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: -140, altitude: 66, distance: 82, orbit: false, showTrees: true, showLabels: false, focusX: 18, focusZ: -2, targetHeight: 12,
                movieClock: { start: "2026-05-13T11:20:00+02:00", timeScale: 1 }, showMovieClock: true, schoolBells: true }}
            />
            <Composition
              id="HalleSchoolBell"
              component={HalleNeighborhoodScene}
              durationInFrames={600}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: -140, altitude: 66, distance: 82, orbit: false, showTrees: true, showLabels: false, focusX: 18, focusZ: -2, targetHeight: 12,
                movieClock: { start: "2026-05-13T11:19:55+02:00", timeScale: 1 }, showMovieClock: true, schoolBells: true }}
            />
            <Composition
              id="HalleSchoolGlassDay"
              component={HalleNeighborhoodScene}
              durationInFrames={300}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{"azimuth":179.5,"altitude":12.9,"distance":25.5,"orbit":false,"showTrees":true,"showLabels":false,"focusX":9.03,"focusZ":-27.5,"targetHeight":12.4,"movieClock":{"start":"2026-05-13T11:20:00+02:00","timeScale":1},"showMovieClock":true}}
            />
            <Composition
              id="HalleSchoolGlassNight"
              component={HalleNeighborhoodScene}
              durationInFrames={300}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{"azimuth":179.5,"altitude":12.9,"distance":25.5,"orbit":false,"showTrees":true,"showLabels":false,"focusX":9.03,"focusZ":-27.5,"targetHeight":12.4,"movieClock":{"start":"2026-05-13T22:00:00+02:00","timeScale":1},"showMovieClock":true}}
            />
            <Composition
              id="HalleSchoolSunrise"
              component={HalleNeighborhoodScene}
              durationInFrames={300}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: 35, altitude: 40, distance: 100, fieldOfView: 55, orbit: false, showTrees: true, showLabels: false, focusX: 4, focusZ: 1, targetHeight: 12,
                movieClock: { start: "2026-05-13T05:45:00+02:00", timeScale: 0 }, showMovieClock: true }}
            />
            <Composition
              id="HalleSchoolNoon"
              component={HalleNeighborhoodScene}
              durationInFrames={300}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: 35, altitude: 40, distance: 100, fieldOfView: 55, orbit: false, showTrees: true, showLabels: false, focusX: 4, focusZ: 1, targetHeight: 12,
                movieClock: { start: "2026-05-13T13:08:42+02:00", timeScale: 0 }, showMovieClock: true }}
            />
            <Composition
              id="HalleSchoolSunset"
              component={HalleNeighborhoodScene}
              durationInFrames={300}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: 35, altitude: 40, distance: 100, fieldOfView: 55, orbit: false, showTrees: true, showLabels: false, focusX: 4, focusZ: 1, targetHeight: 12,
                movieClock: { start: "2026-05-13T20:35:00+02:00", timeScale: 0 }, showMovieClock: true }}
            />
            <Composition
              id="HalleSchoolSunDay"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ azimuth: -140, altitude: 66, distance: 82, orbit: false, showTrees: true, showLabels: false, focusX: 18, focusZ: -2, targetHeight: 12,
                movieClock: { start: "2026-05-13T00:00:00+02:00", timeScale: 3600 }, showMovieClock: true }}
            />
          </Folder>
        </Folder>
      </Folder>
      <Folder name="Interiors">
        <Folder name="Keller">
          <Folder name="Whole-school">
            <Folder name="Plan">
              <Composition id="HalleSchoolCellar" component={SchoolFloorScene} durationInFrames={720} fps={30} width={1920} height={1600}
                defaultProps={{level:-1,title:"Keller / cellar",note:"Existing external cellar stair access only. Cellar rooms and connecting corridors are not yet modeled.",showLabels:true}} />
            </Folder>
          </Folder>
        </Folder>
        <Folder name="Erdgeschoss">
          <Folder name="Whole-school">
            <Folder name="Plan">
              <Composition id="HalleSchoolErdgeschoss" component={SchoolFloorScene} durationInFrames={720} fps={30} width={1920} height={1600}
                defaultProps={{level:0,title:"Erdgeschoss",note:"Westflur with opposing entrances, south exit, wardrobe benches, Lehrerzimmer and open Mittelflur/Hort connections.",showLabels:true}} />
            </Folder>
          </Folder>
          <Folder name="West-hallway">
            <Folder name="South">
              <Composition id="HalleWestGroundHallway" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{azimuth:0,altitude:0,distance:20,orbit:false,showTrees:false,showLabels:false,focusX:1,focusZ:13,targetHeight:10,fieldOfView:72,westGroundView:"hall"}} />
              <Composition id="HalleWestGroundHallwaySouth" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{azimuth:0,altitude:0,distance:20,orbit:false,showTrees:false,showLabels:false,focusX:1,focusZ:13,targetHeight:10,fieldOfView:72,westGroundView:"south"}} />
            </Folder>
            <Folder name="West">
              <Composition id="HalleWestGroundHallwayEntrances" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{azimuth:0,altitude:0,distance:20,orbit:false,showTrees:false,showLabels:false,focusX:1,focusZ:13,targetHeight:10,fieldOfView:72,westGroundView:"entrances"}} />
            </Folder>
          </Folder>
        </Folder>
        <Folder name="1-OG">
          <Folder name="Whole-school">
            <Folder name="Plan">
              <Composition id="HalleSchoolFloor1" component={SchoolFloorScene} durationInFrames={720} fps={30} width={1920} height={1600}
                defaultProps={{level:1,title:"1. OG",note:"Aula · Turnhalle · service kitchen · north hallway · west hallway — shared elevated entrance level.",showLabels:true}} />
            </Folder>
          </Folder>
          <Folder name="Aula">
            <Folder name="North">
              <Composition id="HalleAulaNorth" component={AulaScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{view:"north",lightsOn:true,showLegend:false}} />
              <Composition id="HalleAulaService" component={AulaScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{view:"service",lightsOn:true,showLegend:false}} />
              <Composition id="HalleAulaServiceInSchool" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{azimuth:0,altitude:0,distance:20,orbit:false,showTrees:false,showLabels:false,focusX:-6,focusZ:-19,targetHeight:12.5,fieldOfView:69,aulaView:"service"}} />
              <Composition id="HalleAulaTrayRack" component={AulaScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{view:"rack",lightsOn:true,showLegend:false}} />
            </Folder>
            <Folder name="East">
              <Composition id="HalleAulaEntrances" component={AulaScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{view:"entrances",lightsOn:true,showLegend:false}} />
              <Composition id="HalleAulaTrolley" component={AulaScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{view:"trolley",lightsOn:true,showLegend:false}} />
            </Folder>
            <Folder name="South">
              <Composition id="HalleAulaStage" component={AulaScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{view:"stage",lightsOn:true,showLegend:false}} />
              <Composition id="HalleAulaStageSteps" component={AulaScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{view:"steps",lightsOn:true,showLegend:false}} />
              <Composition id="HalleAulaInSchool" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{azimuth:0,altitude:0,distance:20,orbit:false,showTrees:false,showLabels:false,focusX:-6,focusZ:-9,targetHeight:13,fieldOfView:67,aulaView:"stage"}} />
            </Folder>
            <Folder name="Plan">
              <Composition id="HalleAulaMap" component={AulaScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{view:"map",lightsOn:false,showLegend:true}} />
            </Folder>
          </Folder>
          <Folder name="Service-kitchen">
            <Folder name="North">
              <Composition id="HalleAulaKitchen" component={AulaScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{view:"kitchen",lightsOn:true,showLegend:false}} />
              <Composition id="HalleAulaKitchenInSchool" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{azimuth:0,altitude:0,distance:20,orbit:false,showTrees:false,showLabels:false,focusX:-6,focusZ:-19,targetHeight:12.5,fieldOfView:84,aulaView:"kitchen"}} />
            </Folder>
            <Folder name="Plan">
              <Composition id="HalleAulaKitchenMap" component={AulaScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{view:"kitchen-map",lightsOn:true,showLegend:false}} />
              <Composition id="HalleServiceConnectionMap" component={AulaScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{view:"service-link-map",lightsOn:true,showLegend:false,serviceDoorOpen:1}} />
            </Folder>
          </Folder>
          <Folder name="North-hallway">
            <Folder name="West">
              <Composition
                id="HalleNorthHallwayReference"
                component={HalleNeighborhoodScene}
                durationInFrames={720}
                fps={30}
                width={1080}
                height={1440}
                defaultProps={{ azimuth: 0, altitude: 0, distance: 0, orbit: false, showTrees: true, showLabels: false, focusX: 0, focusZ: 0, targetHeight: 0, hallway: true, hallwayWalk: false }}
              />
              <Composition id="HalleServiceHallDoor" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{azimuth:0,altitude:0,distance:20,orbit:false,showTrees:false,showLabels:false,focusX:-6,focusZ:-19,targetHeight:12.5,fieldOfView:78,aulaView:"service-hall-door",serviceDoorOpen:1}} />
            </Folder>
          </Folder>
          <Folder name="West-hallway">
            <Folder name="South">
              <Composition id="HalleWestHallway" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{azimuth:0,altitude:0,distance:20,orbit:false,showTrees:false,showLabels:false,focusX:0,focusZ:0,targetHeight:12,fieldOfView:74,aulaView:"west-hall"}} />
              <Composition id="HalleWestHallwayStairs" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{azimuth:0,altitude:0,distance:20,orbit:false,showTrees:false,showLabels:false,focusX:0,focusZ:0,targetHeight:12,fieldOfView:68,aulaView:"west-stairs"}} />
            </Folder>
            <Folder name="West">
              <Composition id="HalleWestHallwayAquarium" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{azimuth:0,altitude:0,distance:20,orbit:false,showTrees:false,showLabels:false,focusX:0,focusZ:0,targetHeight:12,fieldOfView:66,aulaView:"west-aquarium"}} />
            </Folder>
            <Folder name="Plan">
              <Composition id="HalleWestHallwayMap" component={AulaScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{view:"west-map",lightsOn:true,showLegend:false}} />
            </Folder>
          </Folder>
          <Folder name="Turnhalle">
            <Folder name="North">
              <Composition id="HalleTurnhalleInterior" component={SchoolGymScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{view:"north",lightsOn:true,showLegend:false}} />
            </Folder>
            <Folder name="South">
              <Composition id="HalleTurnhalleSouth" component={SchoolGymScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{view:"south",lightsOn:true,showLegend:false}} />
            </Folder>
            <Folder name="West">
              <Composition id="HalleTurnhalleInnerWall" component={SchoolGymScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{view:"wall",lightsOn:true,showLegend:false}} />
            </Folder>
            <Folder name="Plan">
              <Composition id="HalleTurnhalleMap" component={SchoolGymScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{view:"map",lightsOn:false,showLegend:true}} />
            </Folder>
          </Folder>
        </Folder>
        <Folder name="2-OG">
          <Folder name="Whole-school">
            <Folder name="Plan">
              <Composition id="HalleSchoolFloor2" component={SchoolFloorScene} durationInFrames={720} fps={30} width={1920} height={1600}
                defaultProps={{level:2,title:"2. OG",note:"Existing Aula balcony and upper west stair landing. Further upper corridors are still to be built.",showLabels:true}} />
            </Folder>
          </Folder>
          <Folder name="Aula">
            <Folder name="South">
              <Composition id="HalleAulaBalcony" component={AulaScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{view:"balcony",lightsOn:true,showLegend:false}} />
            </Folder>
          </Folder>
        </Folder>
        <Folder name="3-OG">
          <Folder name="Whole-school">
            <Folder name="Plan">
              <Composition id="HalleSchoolFloor3" component={SchoolFloorScene} durationInFrames={720} fps={30} width={1920} height={1600}
                defaultProps={{level:3,title:"3. OG",note:"No interior is currently registered on this level. The school footprint is shown for orientation.",showLabels:true}} />
            </Folder>
          </Folder>
        </Folder>
        <Folder name="4-OG">
          <Folder name="Whole-school">
            <Folder name="Plan">
              <Composition id="HalleSchoolFloor4" component={SchoolFloorScene} durationInFrames={720} fps={30} width={1920} height={1600}
                defaultProps={{level:4,title:"4. OG · rooftop",note:"Video-reconstructed classroom — floor label corrected to the rooftop level; existing registered geometry retained.",showLabels:true}} />
            </Folder>
          </Folder>
          <Folder name="Classroom">
            <Folder name="East">
              <Composition id="HalleClassroomEast" component={ClassroomScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{view:"east",lightsOn:true,showLegend:false}} />
              <Composition id="HalleClassroomEastDoorPlate" component={SchoolClassroomDoorShot} durationInFrames={90} fps={30} width={1920} height={1080} defaultProps={{ inspection: true, showAttribution: true }} />
              <Composition id="HalleClassroomInSchool" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{azimuth:0,altitude:16,distance:7,orbit:false,showTrees:false,showLabels:false,focusX:13.6,focusZ:6.96,targetHeight:15.939,fieldOfView:48,classroomView:"east"}} />
            </Folder>
            <Folder name="West">
              <Composition id="HalleClassroomWest" component={ClassroomScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{view:"west",lightsOn:true,showLegend:false}} />
              <Composition id="HalleClassroomClawd" component={ClassroomScene} durationInFrames={228} fps={30} width={1920} height={1080}
                defaultProps={{view:"clawd",lightsOn:true,showLegend:false}} />
              <Composition id="HalleClassroomCapeStudent" component={ClassroomScene} durationInFrames={252} fps={30} width={1920} height={1080}
                defaultProps={{view:"cape-student",lightsOn:true,showLegend:false}} />
              <Composition id="HalleClassroomWashbasin" component={ClassroomScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{view:"washbasin",lightsOn:true,showLegend:false}} />
            </Folder>
            <Folder name="South">
              <Composition id="HalleClassroomWindows" component={ClassroomScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{view:"windows",lightsOn:true,showLegend:false}} />
            </Folder>
            <Folder name="Plan">
              <Composition id="HalleClassroomMap" component={ClassroomScene} durationInFrames={720} fps={30} width={1920} height={1080}
                defaultProps={{view:"map",lightsOn:false,showLegend:true}} />
            </Folder>
          </Folder>
        </Folder>
      </Folder>
      <Folder name="Walkthroughs">
        <Folder name="Between-floors">
          <Folder name="1-OG-to-Erdgeschoss">
            <Composition id="HalleAulaToWestGroundHallway" component={HalleNeighborhoodScene} durationInFrames={1140} fps={30} width={1920} height={1080}
              defaultProps={{azimuth:0,altitude:0,distance:20,orbit:false,showTrees:false,showLabels:false,focusX:1,focusZ:13,targetHeight:10,fieldOfView:72,westGroundView:"walk"}} />
          </Folder>
          <Folder name="Erdgeschoss-to-1-OG">
            <Composition id="HalleWestGroundHallwayToAula" component={HalleNeighborhoodScene} durationInFrames={1140} fps={30} width={1920} height={1080}
              defaultProps={{azimuth:0,altitude:0,distance:20,orbit:false,showTrees:false,showLabels:false,focusX:1,focusZ:13,targetHeight:10,fieldOfView:72,westGroundView:"return"}} />
          </Folder>
        </Folder>
        <Folder name="1-OG">
          <Folder name="North-hallway">
            <Folder name="West">
              <Composition
                id="HalleNorthHallway"
                component={HalleNeighborhoodScene}
                durationInFrames={720}
                fps={30}
                width={1920}
                height={1080}
                defaultProps={{ azimuth: 0, altitude: 0, distance: 0, orbit: false, showTrees: true, showLabels: false, focusX: 0, focusZ: 0, targetHeight: 0, hallway: true, hallwayWalk: true }}
              />
            </Folder>
          </Folder>
          <Folder name="North-and-West-hallways">
            <Folder name="North-to-West">
              <Composition id="HalleNorthToWestHallway" component={HalleNeighborhoodScene} durationInFrames={1080} fps={30} width={1920} height={1080}
                defaultProps={{azimuth:0,altitude:0,distance:20,orbit:false,showTrees:false,showLabels:false,focusX:0,focusZ:0,targetHeight:12,fieldOfView:74,aulaView:"west-walk"}} />
            </Folder>
            <Folder name="West-to-North">
              <Composition id="HalleWestToNorthHallway" component={HalleNeighborhoodScene} durationInFrames={1080} fps={30} width={1920} height={1080}
                defaultProps={{azimuth:0,altitude:0,distance:20,orbit:false,showTrees:false,showLabels:false,focusX:0,focusZ:0,targetHeight:12,fieldOfView:74,aulaView:"west-return"}} />
            </Folder>
          </Folder>
          <Folder name="Service-and-North-hallway">
            <Folder name="Hall-to-service">
              <Composition id="HalleServiceFromHallway" component={HalleNeighborhoodScene} durationInFrames={1080} fps={30} width={1920} height={1080}
                defaultProps={{azimuth:0,altitude:0,distance:20,orbit:false,showTrees:false,showLabels:false,focusX:-6,focusZ:-19,targetHeight:12.5,fieldOfView:76,aulaView:"service-walk"}} />
            </Folder>
            <Folder name="Service-to-hall">
              <Composition id="HalleServiceToHallway" component={HalleNeighborhoodScene} durationInFrames={1080} fps={30} width={1920} height={1080}
                defaultProps={{azimuth:0,altitude:0,distance:20,orbit:false,showTrees:false,showLabels:false,focusX:-6,focusZ:-19,targetHeight:12.5,fieldOfView:76,aulaView:"service-return"}} />
            </Folder>
          </Folder>
        </Folder>
      </Folder>
      <Folder name="Medi-mobil-Am-Gastronom">
        <Composition id="HalleMediMobilMap" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{inspection:{location:"Medi mobil, Am Gastronom, west of the school",subject:"Circular brick pavilion, scalloped radial roof, garden and parking",addressCertainty:"Official LoD2/DGM/DOP20 registration plus July 2022 and May 2023 Street View; hidden details interpreted",title:"Medi mobil · aerial registration review",view:"Source outline retained. Fifty roof ribs counted in DOP20; representative parked vehicles."},azimuth:0,altitude:103,distance:0.1,fieldOfView:40,orbit:false,showTrees:false,showLabels:false,focusX:-97.373,focusZ:-6.781,targetHeight:9.5,movieClock:{start:"2022-07-15T13:00:00+02:00",timeScale:0}}}/>
        <Composition id="HalleMediMobilEntrance" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{inspection:{location:"Medi mobil, Am Gastronom, west of the school",subject:"Blue garden gate, red brick, white glazing and blinds, garden lanterns and canopy",addressCertainty:"Public Street View approaches; west garden obscured by trees, not a complete hidden-fixture census",title:"Medi mobil · entrance and east garden",view:"Original modeled details; no Google imagery embedded."},azimuth:90,altitude:11.2,distance:30,fieldOfView:76,orbit:false,showTrees:true,showLabels:false,focusX:-97.373,focusZ:0.5,targetHeight:11.8,movieClock:{start:"2022-07-15T13:00:00+02:00",timeScale:0}}}/>
      </Folder>
      <Folder name="AWO-Zscherbener-Strasse">
        <Composition
          id="HalleAwoBuilding"
          component={HalleNeighborhoodScene}
          durationInFrames={720}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ inspection: {"location":"AWO complex across Zscherbener Str. from the school","subject":"AWO building ensemble","addressCertainty":"Site established; house number not asserted","title":"AWO · Zscherbener Str. · ensemble","view":"Overview"}, azimuth: -88, altitude: 34, distance: 94, orbit: false, showTrees: false, showLabels: false, focusX: -11, focusZ: 101, targetHeight: 12.5 }}
        />
        <Composition
          id="HalleAwoFacade"
          component={HalleNeighborhoodScene}
          durationInFrames={720}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ inspection: {"location":"AWO complex across Zscherbener Str. from the school","subject":"AWO green leaf-shaped wing","addressCertainty":"Site established; house number not asserted","title":"AWO · Zscherbener Str. · green wing facade","view":"Green wing facade"}, azimuth: -84, altitude: 13.2, distance: 45, fieldOfView: 46, orbit: false, showTrees: false, showLabels: false, focusX: -14, focusZ: 88.5, targetHeight: 14.3 }}
        />
        <Composition
          id="HalleAwoEntrance"
          component={HalleNeighborhoodScene}
          durationInFrames={720}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ inspection: {"location":"AWO complex across Zscherbener Str. from the school","subject":"AWO glazed entrance pavilion","addressCertainty":"Site established; house number not asserted","title":"AWO · Zscherbener Str. · pavilion entrance","view":"Pavilion entrance"}, azimuth: -102, altitude: 13.5, distance: 43, orbit: false, showTrees: false, showLabels: false, focusX: -24, focusZ: 116.5, targetHeight: 11.6 }}
        />
      </Folder>
      <Folder name="Residential">
        <Folder name="Zscherbener-Strasse-12-15">
          <Folder name="North-main-street-facade">
            <Composition id="HalleZscherbener12To15North" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={2880} height={1080} defaultProps={{"inspection":{"location":"Zscherbener Str. 12–15, southwest of the school","subject":"Abandoned sealed residential row: north frontage and east end only","addressCertainty":"Whole row identified by user; Street View labels 13–15 corroborate the frontage","title":"Zscherbener Str. 12–15 · North street facade panorama","view":"North street facade panorama; tree-hidden sealing details interpreted"},"azimuth":180,"altitude":24,"distance":41,"fieldOfView":62,"orbit":false,"showTrees":false,"showLabels":false,"focusX":-119,"focusZ":67,"targetHeight":23.5,"movieClock":{"start":"2022-07-15T06:45:00+02:00","timeScale":0}}} />
            <Composition id="HalleZscherbener12To15Screens" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Zscherbener Str. 12–15, southwest of the school","subject":"Abandoned sealed residential row: north frontage and east end only","addressCertainty":"Whole row identified by user; Street View labels 13–15 corroborate the frontage","title":"Zscherbener Str. 12–15 · North screens and entrance of no. 13","view":"North screens and entrance of no. 13; tree-hidden sealing details interpreted"},"azimuth":180,"altitude":21,"distance":24,"fieldOfView":64,"orbit":false,"showTrees":false,"showLabels":false,"focusX":-103.5,"focusZ":68.65,"targetHeight":23,"movieClock":{"start":"2022-07-15T06:45:00+02:00","timeScale":0}}} />
            <Composition id="HalleZscherbener12To15SealedGround" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Zscherbener Str. 12–15, southwest of the school","subject":"Abandoned sealed residential row: north frontage and east end only","addressCertainty":"Whole row identified by user; Street View labels 13–15 corroborate the frontage","title":"Zscherbener Str. 12–15 · Cemented ground floor and locked porch","view":"Cemented ground floor and locked porch; tree-hidden sealing details interpreted"},"azimuth":166,"altitude":10.5,"distance":16,"fieldOfView":62,"orbit":false,"showTrees":false,"showLabels":false,"focusX":-76,"focusZ":67,"targetHeight":11.1,"movieClock":{"start":"2022-07-15T06:45:00+02:00","timeScale":0}}} />
            <Composition id="HalleZscherbener12To15Cellar" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Zscherbener Str. 12–15, southwest of the school","subject":"Abandoned sealed residential row: north frontage and east end only","addressCertainty":"Whole row identified by user; Street View labels 13–15 corroborate the frontage","title":"Zscherbener Str. 12–15 · Recessed north cellar stairwell beside no. 14","view":"Recessed north cellar stairwell beside no. 14; tree-hidden sealing details interpreted"},"azimuth":180,"altitude":11.6,"distance":9,"fieldOfView":62,"orbit":false,"showTrees":false,"showLabels":false,"focusX":-125.7,"focusZ":63.5,"targetHeight":7.6,"movieClock":{"start":"2022-07-15T06:45:00+02:00","timeScale":0}}} />
          </Folder>
          <Folder name="East-end">
            <Composition id="HalleZscherbener12To15East" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Zscherbener Str. 12–15, southwest of the school","subject":"Abandoned sealed residential row: north frontage and east end only","addressCertainty":"Whole row identified by user; Street View labels 13–15 corroborate the frontage","title":"Zscherbener Str. 12–15 · East end with nine recessed loggias","view":"East end with nine recessed loggias; tree-hidden sealing details interpreted"},"azimuth":90,"altitude":23,"distance":29,"fieldOfView":68,"orbit":false,"showTrees":false,"showLabels":false,"focusX":-61.5,"focusZ":77,"targetHeight":23.5,"movieClock":{"start":"2022-07-15T06:45:00+02:00","timeScale":0}}} />
          </Folder>
          <Folder name="West-end">
            <Composition id="HalleZscherbener12To15West" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Zscherbener Str. 12–15, southern Harzgeroder side and west end","subject":"Separate west/south pass; completed north/east profiles retained","addressCertainty":"Whole row identified by user; panorama road labels are not new house-number assignments","title":"Zscherbener Str. 12–15 · West gable with nine weathered recessed loggias","view":"West gable with nine weathered recessed loggias; obscured repeats and dimensions interpreted"},"azimuth":-90,"altitude":24,"distance":30,"fieldOfView":64,"orbit":false,"showTrees":false,"showLabels":false,"focusX":-177.5,"focusZ":69.5,"targetHeight":23.5,"movieClock":{"start":"2022-07-15T16:30:00+02:00","timeScale":0}}} />
            <Composition id="HalleZscherbener12To15Southwest" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Zscherbener Str. 12–15, southern Harzgeroder side and west end","subject":"Separate west/south pass; completed north/east profiles retained","addressCertainty":"Whole row identified by user; panorama road labels are not new house-number assignments","title":"Zscherbener Str. 12–15 · Southwest corner and the first southern window bays","view":"Southwest corner and the first southern window bays; obscured repeats and dimensions interpreted"},"azimuth":-42,"altitude":18,"distance":37,"fieldOfView":62,"orbit":false,"showTrees":false,"showLabels":false,"focusX":-172,"focusZ":76,"targetHeight":23,"movieClock":{"start":"2022-07-15T16:30:00+02:00","timeScale":0}}} />
          </Folder>
          <Folder name="South-rear-facade">
            <Composition id="HalleZscherbener12To15South" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={2880} height={1080} defaultProps={{"inspection":{"location":"Zscherbener Str. 12–15, southern Harzgeroder side and west end","subject":"Separate west/south pass; completed north/east profiles retained","addressCertainty":"Whole row identified by user; panorama road labels are not new house-number assignments","title":"Zscherbener Str. 12–15 · Southern frontage panorama","view":"Southern frontage panorama; obscured repeats and dimensions interpreted"},"azimuth":0,"altitude":24,"distance":43,"fieldOfView":62,"orbit":false,"showTrees":false,"showLabels":false,"focusX":-119,"focusZ":79.2,"targetHeight":23.5,"movieClock":{"start":"2022-07-15T14:00:00+02:00","timeScale":0}}} />
            <Composition id="HalleZscherbener12To15SouthWindows" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Zscherbener Str. 12–15, southern Harzgeroder side and west end","subject":"Separate west/south pass; completed north/east profiles retained","addressCertainty":"Whole row identified by user; panorama road labels are not new house-number assignments","title":"Zscherbener Str. 12–15 · Southern transoms, small sashes and ribbed infill","view":"Southern transoms, small sashes and ribbed infill; obscured repeats and dimensions interpreted"},"azimuth":0,"altitude":21,"distance":24,"fieldOfView":62,"orbit":false,"showTrees":false,"showLabels":false,"focusX":-132,"focusZ":78.0,"targetHeight":23,"movieClock":{"start":"2022-07-15T14:00:00+02:00","timeScale":0}}} />
            <Composition id="HalleZscherbener12To15SouthGround" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Zscherbener Str. 12–15, southern Harzgeroder side and west end","subject":"Separate west/south pass; completed north/east profiles retained","addressCertainty":"Whole row identified by user; panorama road labels are not new house-number assignments","title":"Zscherbener Str. 12–15 · Sealed southern ground-floor openings and service pipes","view":"Sealed southern ground-floor openings and service pipes; obscured repeats and dimensions interpreted"},"azimuth":0,"altitude":11.3,"distance":17,"fieldOfView":58,"orbit":false,"showTrees":false,"showLabels":false,"focusX":-132,"focusZ":78.0,"targetHeight":11.5,"movieClock":{"start":"2022-07-15T14:00:00+02:00","timeScale":0}}} />
          </Folder>
          <Folder name="Street-lanterns-and-markings">
            <Folder name="Western-crossing-signals">
              <Composition id="HalleZscherbener12To15CrossingSignals" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Western pedestrian crossing on Zscherbener Str., beside 12–15 / Harzgeroder Str.","subject":"Two opposing curbside traffic signal assemblies and retained crossing marks","addressCertainty":"Crossing visually registered to retained street geometry; offsets and heights estimated","title":"Zscherbener Str. 12–15 · Western crossing signals","view":"July 2022 Street View from both approaches; frozen road-green / pedestrian-red illustrative phase"},"azimuth":70,"altitude":13.5,"distance":20,"fieldOfView":58,"orbit":false,"showTrees":false,"showLabels":false,"focusX":-183.6,"focusZ":49.5,"targetHeight":10,"movieClock":{"start":"2022-07-15T10:00:00+02:00","timeScale":0}}} />
              <Composition id="HalleZscherbener12To15NorthSignal" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"North curb of western Zscherbener Str. pedestrian crossing","subject":"North mast, road heads, lower pedestrian unit and yellow request box","addressCertainty":"Photo-based fixture dimensions and obscured pedestrian details interpreted","title":"Zscherbener Str. 12–15 · North crossing mast","view":"Original generic pedestrian symbols; white top fixture function unverified; signal phase frozen"},"azimuth":-55,"altitude":10.2,"distance":6.4,"fieldOfView":52,"orbit":false,"showTrees":false,"showLabels":false,"focusX":-180.52,"focusZ":45.14,"targetHeight":10.3,"movieClock":{"start":"2022-07-15T10:00:00+02:00","timeScale":0}}} />
              <Composition id="HalleZscherbener12To15SouthSignal" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"South curb of western Zscherbener Str. pedestrian crossing, beside 12–15","subject":"South mast and opposing three-lens road heads with open visors","addressCertainty":"Photo-based fixture dimensions and obscured pedestrian details interpreted","title":"Zscherbener Str. 12–15 · South crossing mast","view":"Original generic pedestrian symbols; white top fixture function unverified; signal phase frozen"},"azimuth":120,"altitude":10.2,"distance":6.4,"fieldOfView":52,"orbit":false,"showTrees":false,"showLabels":false,"focusX":-186.60,"focusZ":53.66,"targetHeight":10.3,"movieClock":{"start":"2022-07-15T10:00:00+02:00","timeScale":0}}} />
            </Folder>
            <Composition id="HalleZscherbener12To15StreetOverview" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={2880} height={1080} defaultProps={{"inspection":{"location":"Zscherbener Str. 12–15 and immediate Harzgeroder / Schoenebecker access streets","subject":"Main-street lanterns and signal-crossing paint","addressCertainty":"Whole row identified by user; street fixtures visually registered, not surveyed","title":"Zscherbener Str. 12–15 · Main-street lanterns and signal-crossing paint","view":"July 2022 Street View; fixture dimensions and obscured paint interpreted"},"azimuth":180,"altitude":43,"distance":68,"fieldOfView":60,"orbit":false,"showTrees":false,"showLabels":false,"focusX":-121,"focusZ":52,"targetHeight":16,"movieClock":{"start":"2022-07-15T07:15:00+02:00","timeScale":0}}} />
            <Composition id="HalleZscherbener12To15StreetLamp" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Zscherbener Str. 12–15 and immediate Harzgeroder / Schoenebecker access streets","subject":"Curved-arm lantern and main-street center dashes","addressCertainty":"Whole row identified by user; street fixtures visually registered, not surveyed","title":"Zscherbener Str. 12–15 · Curved-arm lantern and main-street center dashes","view":"July 2022 Street View; fixture dimensions and obscured paint interpreted"},"azimuth":-80,"altitude":11.9,"distance":37,"fieldOfView":62,"orbit":false,"showTrees":false,"showLabels":false,"focusX":-117,"focusZ":52,"targetHeight":11.3,"movieClock":{"start":"2022-07-15T14:00:00+02:00","timeScale":0}}} />
            <Composition id="HalleZscherbener12To15RearStreet" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Zscherbener Str. 12–15 and immediate Harzgeroder / Schoenebecker access streets","subject":"Two shorter rear-lane lamps and parking separators","addressCertainty":"Whole row identified by user; street fixtures visually registered, not surveyed","title":"Zscherbener Str. 12–15 · Two shorter rear-lane lamps and parking separators","view":"July 2022 Street View; fixture dimensions and obscured paint interpreted"},"azimuth":-88,"altitude":16,"distance":42,"fieldOfView":64,"orbit":false,"showTrees":false,"showLabels":false,"focusX":-148,"focusZ":98,"targetHeight":10.5,"movieClock":{"start":"2022-07-15T16:30:00+02:00","timeScale":0}}} />
            <Composition id="HalleZscherbener12To15StreetNight" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080} defaultProps={{"inspection":{"location":"Zscherbener Str. 12–15 and immediate Harzgeroder / Schoenebecker access streets","subject":"Blue-hour street lighting, interpreted warm-white output","addressCertainty":"Whole row identified by user; street fixtures visually registered, not surveyed","title":"Zscherbener Str. 12–15 · Blue-hour street lighting","view":"July 2022 Street View; fixture dimensions and obscured paint interpreted"},"azimuth":-80,"altitude":11.9,"distance":37,"fieldOfView":62,"orbit":false,"showTrees":false,"showLabels":false,"focusX":-117,"focusZ":52,"targetHeight":11.3,"movieClock":{"start":"2022-07-15T22:00:00+02:00","timeScale":0}}} />
          </Folder>
        </Folder>
        <Folder name="Zerbster-Strasse-1-23">
          <Folder name="North-entrance-facade">
            <Composition id="HalleZerbsterRowNorth" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
            defaultProps={{ inspection: {"location":"Zerbster Str. 1–23, north of the school","subject":"Five-storey residential row","addressCertainty":"Whole-row range confirmed; individual entrance numbers are not assigned","title":"Zerbster Str. 1–23 · north entrance facade","view":"North facade"},azimuth:180,altitude:21,distance:48,fieldOfView:100,orbit:false,showTrees:false,showLabels:false,focusX:89,focusZ:-89,targetHeight:16}} />
            <Composition id="HalleZerbsterRowEntrance" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
            defaultProps={{ inspection: {"location":"Zerbster Str. 1–23, north of the school","subject":"Five-storey residential row","addressCertainty":"Whole-row range confirmed; individual entrance numbers are not assigned","title":"Zerbster Str. 1–23 · eastern north-facade entrance","view":"East-end entrance detail; individual house number unassigned"},azimuth:178,altitude:10.2,distance:25,fieldOfView:50,orbit:false,showTrees:false,showLabels:false,focusX:161,focusZ:-91,targetHeight:15.4}} />
          </Folder>
          <Folder name="South-balcony-facade">
            <Composition id="HalleZerbsterRowSouth" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
            defaultProps={{ inspection: {"location":"Zerbster Str. 1–23, north of the school","subject":"Five-storey residential row","addressCertainty":"Whole-row range confirmed; individual entrance numbers are not assigned","title":"Zerbster Str. 1–23 · south balcony facade","view":"South facade; tree-hidden repeats remain provisional"},azimuth:0,altitude:22,distance:135,fieldOfView:44,orbit:false,showTrees:true,showLabels:false,focusX:89,focusZ:-79,targetHeight:16}} />
            <Composition id="HalleZerbsterRowBalconies" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
            defaultProps={{ inspection: {"location":"Zerbster Str. 1–23, north of the school","subject":"Five-storey residential row","addressCertainty":"Whole-row range confirmed; individual entrance numbers are not assigned","title":"Zerbster Str. 1–23 · south balcony detail","view":"South balcony detail"},azimuth:8,altitude:11,distance:27,fieldOfView:50,orbit:false,showTrees:false,showLabels:false,focusX:86,focusZ:-79,targetHeight:15.5}} />
          </Folder>
          <Folder name="End-gables">
            <Composition id="HalleZerbsterRowWestEnd" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
            defaultProps={{ inspection: {"location":"Zerbster Str. 1–23, north of the school","subject":"Five-storey residential row","addressCertainty":"Whole-row range confirmed; individual entrance numbers are not assigned","title":"Zerbster Str. 1–23 · west end gable","view":"West end"},azimuth:-70,altitude:14,distance:32,fieldOfView:48,orbit:false,showTrees:false,showLabels:false,focusX:10,focusZ:-82,targetHeight:16}} />
            <Composition id="HalleZerbsterRowEastEnd" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
            defaultProps={{ inspection: {"location":"Zerbster Str. 1–23, north of the school","subject":"Five-storey residential row","addressCertainty":"Whole-row range confirmed; individual entrance numbers are not assigned","title":"Zerbster Str. 1–23 · east end gable","view":"East end"},azimuth:70,altitude:14,distance:32,fieldOfView:48,orbit:false,showTrees:false,showLabels:false,focusX:168,focusZ:-86,targetHeight:16}} />
          </Folder>
        </Folder>
        <Folder name="Katharinen-Wohnanlage-Zerbster-Strasse">
          <Folder name="East-facade-First-16-pairs">
            <Composition id="HalleKatharinenFacade" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
              defaultProps={{inspection:{"location":"Katharinen-Wohnanlage, Zerbster Str., northwest of the school","subject":"First ten-storey compound-house section: sixteen paired bays and south screen gable","addressCertainty":"Site identified by the user and map; Street View road label is not assigned as a verified building house number","sourceBuildingId":"DEST_DESTLIKA0000SG2W","title":"Katharinen-Wohnanlage · first 16 pairs · east facade","view":"East facade; first sixteen paired bays only"},azimuth:90,altitude:24.6,distance:32,fieldOfView:68,orbit:false,showTrees:false,showLabels:false,focusX:-40.35,focusZ:-75.35,targetHeight:23.6,movieClock:{start:"2022-07-15T10:00:00+02:00",timeScale:0}}} />
            <Composition id="HalleKatharinenStreetView" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
              defaultProps={{inspection:{"location":"Katharinen-Wohnanlage, Zerbster Str., northwest of the school","subject":"First ten-storey compound-house section: sixteen paired bays and south screen gable","addressCertainty":"Site identified by the user and map; Street View road label is not assigned as a verified building house number","sourceBuildingId":"DEST_DESTLIKA0000SG2W","title":"Katharinen-Wohnanlage · southern street perspective","view":"Oblique east frontage from Oebisfelder Weg end"},azimuth:24,altitude:10.4,distance:42,fieldOfView:64,orbit:false,showTrees:false,showLabels:false,focusX:-40.35,focusZ:-75.35,targetHeight:23,movieClock:{start:"2022-07-15T10:00:00+02:00",timeScale:0}}} />
            <Composition id="HalleKatharinenFlowers" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
              defaultProps={{inspection:{"location":"Katharinen-Wohnanlage, Zerbster Str., northwest of the school","subject":"First ten-storey compound-house section: sixteen paired bays and south screen gable","addressCertainty":"Site identified by the user and map; Street View road label is not assigned as a verified building house number","sourceBuildingId":"DEST_DESTLIKA0000SG2W","title":"Katharinen-Wohnanlage · alternating flower-box cages","view":"East middle/lower detail; hidden bloom occupancy estimated"},azimuth:90,altitude:16.7,distance:12,fieldOfView:48,orbit:false,showTrees:false,showLabels:false,focusX:-40.2,focusZ:-69,targetHeight:16.7,movieClock:{start:"2022-07-15T10:00:00+02:00",timeScale:0}}} />
            <Composition id="HalleKatharinenService" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
              defaultProps={{inspection:{"location":"Katharinen-Wohnanlage, Zerbster Str., northwest of the school","subject":"First ten-storey compound-house section: sixteen paired bays and south screen gable","addressCertainty":"Site identified by the user and map; Street View road label is not assigned as a verified building house number","sourceBuildingId":"DEST_DESTLIKA0000SG2W","title":"Katharinen-Wohnanlage · three service doors and construction skip","view":"Southern east facade, paved apron and two round covers"},azimuth:65,altitude:10.5,distance:15,fieldOfView:62,orbit:false,showTrees:false,showLabels:false,focusX:-37.7,focusZ:-54.5,targetHeight:10.4,movieClock:{start:"2022-07-15T10:00:00+02:00",timeScale:0}}} />
          </Folder>
          <Folder name="East-facade-Attached-sections">
            <Composition id="HalleKatharinenAttachedFacade" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={2880} height={1080}
              defaultProps={{inspection:{"location":"Katharinen-Wohnanlage, Zerbster Str., attached sections R–V","subject":"East facade within retained scene extent","addressCertainty":"Site identified; individual house numbers unassigned","title":"Katharinen-Wohnanlage · attached east facade","view":"Panoramic inspection; facade continues beyond the northern scene boundary"},azimuth:90,altitude:24.2,distance:40,fieldOfView:76,orbit:false,showTrees:false,showLabels:false,focusX:-45.8,focusZ:-185.3,targetHeight:23.6,movieClock:{start:"2022-07-15T10:00:00+02:00",timeScale:0}}}/>
            <Composition id="HalleKatharinenAttachedEntrance" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
              defaultProps={{inspection:{"location":"Katharinen-Wohnanlage, first attached tiled connector","subject":"Recessed entrance and three-pane glazing","addressCertainty":"Street View road labels are not verified house numbers","sourceBuildingId":"DEST_DESTLIKA0000SG2R","title":"Katharinen-Wohnanlage · southern tiled connector","view":"East entrance and join to the preserved 16-pair section"},azimuth:90,altitude:11.2,distance:20,fieldOfView:58,orbit:false,showTrees:false,showLabels:false,focusX:-45.3,focusZ:-112.6,targetHeight:15,movieClock:{start:"2022-07-15T10:00:00+02:00",timeScale:0}}}/>
            <Composition id="HalleKatharinenAttachedScreens" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
              defaultProps={{inspection:{"location":"Katharinen-Wohnanlage, attached white wing","subject":"White screen bands and pale tiled entrance porch","addressCertainty":"Individual entrance numbers unassigned","sourceBuildingId":"DEST_DESTLIKA0000SG2S","title":"Katharinen-Wohnanlage · attached screens and porch","view":"East detail; three screen rows and recessed porch entrance"},azimuth:90,altitude:18,distance:29,fieldOfView:64,orbit:false,showTrees:false,showLabels:false,focusX:-45.0,focusZ:-159.3,targetHeight:20.5,movieClock:{start:"2022-07-15T10:00:00+02:00",timeScale:0}}}/>
            <Composition id="HalleKatharinenAttachedNorth" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
              defaultProps={{inspection:{"location":"Katharinen-Wohnanlage, northern connector within scene","subject":"Second tiled connector and northern partial white section","addressCertainty":"Facade continues beyond retained model; no end gable asserted","title":"Katharinen-Wohnanlage · northern tiled connector","view":"East detail within existing source geometry"},azimuth:90,altitude:18,distance:32,fieldOfView:58,orbit:false,showTrees:false,showLabels:false,focusX:-48.5,focusZ:-237.0,targetHeight:23,movieClock:{start:"2022-07-15T10:00:00+02:00",timeScale:0}}}/>
          </Folder>
          <Folder name="West-rear-facade">
            <Composition id="HalleKatharinenRear" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={3840} height={1080}
              defaultProps={{inspection:{"location":"Katharinen-Wohnanlage, park-facing west facade","subject":"Rear facade of source sections SG2W and SG2R–V","addressCertainty":"Site identified; individual entrance numbers not asserted","title":"Katharinen-Wohnanlage · west rear panorama","view":"Existing source extent only; northern boundary remains a scene cutoff"},azimuth:-90,altitude:24.2,distance:40,fieldOfView:84,orbit:false,showTrees:false,showLabels:false,focusX:-57.4,focusZ:-154.2,targetHeight:23.6,movieClock:{start:"2022-07-15T16:00:00+02:00",timeScale:0}}}/>
            <Composition id="HalleKatharinenRearFirstSection" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
              defaultProps={{inspection:{"location":"Katharinen-Wohnanlage, Zerbster Str., northwest of the school","subject":"First ten-storey compound-house section: sixteen paired bays and south screen gable","addressCertainty":"Site identified by the user and map; Street View road label is not assigned as a verified building house number","sourceBuildingId":"DEST_DESTLIKA0000SG2W","title":"Katharinen-Wohnanlage · first section · west rear","view":"Paired windows and alternating flower-box cages on the park side"},azimuth:-90,altitude:24.6,distance:34,fieldOfView:68,orbit:false,showTrees:false,showLabels:false,focusX:-57.1,focusZ:-75.0,targetHeight:23.6,movieClock:{start:"2022-07-15T16:00:00+02:00",timeScale:0}}}/>
            <Composition id="HalleKatharinenRearBalconies" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
              defaultProps={{inspection:{"location":"Katharinen-Wohnanlage, west side of the attached wing","subject":"Recessed loggias with pale fronts and metal rails","addressCertainty":"Bay count follows visible repeat; tree-hidden details remain estimated","title":"Katharinen-Wohnanlage · rear loggias","view":"Park-side balcony detail; occasional striped awnings and planters"},azimuth:-90,altitude:20,distance:22,fieldOfView:64,orbit:false,showTrees:false,showLabels:false,focusX:-58.0,focusZ:-172.0,targetHeight:22,movieClock:{start:"2022-07-15T16:00:00+02:00",timeScale:0}}}/>
            <Composition id="HalleKatharinenRearEntrance" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
              defaultProps={{inspection:{"location":"Katharinen-Wohnanlage, southern tiled connector on the park side","subject":"West passage, tiled glazing strip and adjoining rear profiles","addressCertainty":"Source-registered entrance; hardware and steps interpreted","sourceBuildingId":"DEST_DESTLIKA0000SG2R","title":"Katharinen-Wohnanlage · west entrance junction","view":"Rear side of the existing through-passage"},azimuth:-90,altitude:23,distance:28,fieldOfView:64,orbit:false,showTrees:false,showLabels:false,focusX:-54.1,focusZ:-112.57,targetHeight:23.5,movieClock:{start:"2022-07-15T16:00:00+02:00",timeScale:0}}}/>
          </Folder>
          <Folder name="South-screen-gable">
            <Composition id="HalleZerbsterSouth" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
            defaultProps={{ inspection: {"location":"Katharinen-Wohnanlage, Zerbster Str., northwest of the school","subject":"First ten-storey compound-house section: sixteen paired bays and south screen gable","addressCertainty":"Site identified by the user and map; Street View road label is not assigned as a verified building house number","sourceBuildingId":"DEST_DESTLIKA0000SG2W","title":"Katharinen-Wohnanlage · south screen gable","view":"South gable"},azimuth:14,altitude:21,distance:46,fieldOfView:44,orbit:false,showTrees:false,showLabels:false,focusX:-47.92,focusZ:-44.28,targetHeight:23.6}} />
            <Composition id="HalleZerbsterScreenDetail" component={HalleNeighborhoodScene} durationInFrames={720} fps={30} width={1920} height={1080}
            defaultProps={{ inspection: {"location":"Katharinen-Wohnanlage, Zerbster Str., northwest of the school","subject":"First ten-storey compound-house section: sixteen paired bays and south screen gable","addressCertainty":"Site identified by the user and map; Street View road label is not assigned as a verified building house number","sourceBuildingId":"DEST_DESTLIKA0000SG2W","title":"Katharinen-Wohnanlage · patterned screen detail","view":"South screen detail"},azimuth:22,altitude:13.0,distance:8,fieldOfView:50,orbit:false,showTrees:false,showLabels:false,focusX:-51.0,focusZ:-44.20,targetHeight:13.8}} />
          </Folder>
        </Folder>
        <Folder name="Zscherbener-Strasse">
          <Folder name="Row-east-of-AWO">
            <Folder name="North-facade">
              <Composition
              id="HalleResidentialBlock"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ inspection: {"location":"Zscherbener Str., residential row east of AWO","subject":"Five-storey row with projecting glazed stair entrances","addressCertainty":"Entrance no. 3 identified; full modeled row number range not verified","title":"Zscherbener Str. · row east of AWO · north facade","view":"North facade overview"}, azimuth: 179, altitude: 27, distance: 108, orbit: false, showTrees: false, showLabels: false, focusX: 112, focusZ: 77, targetHeight: 15.5 }}
              />
            </Folder>
          </Folder>
          <Folder name="No-3">
            <Folder name="Glazed-stair-entrance">
              <Composition
              id="HalleResidentialEntrance"
              component={HalleNeighborhoodScene}
              durationInFrames={720}
              fps={30}
              width={1920}
              height={1080}
              defaultProps={{ inspection: {"location":"Zscherbener Str., residential row east of AWO","subject":"Five-storey row with projecting glazed stair entrances","addressCertainty":"Entrance no. 3 identified; full modeled row number range not verified","title":"Zscherbener Str. 3 · glazed stair entrance","view":"North entrance detail","sourceBuildingId":"DEST_DESTLIKA0000SG1v"}, azimuth: 175, altitude: 11.2, distance: 24.5, fieldOfView: 50, orbit: false, showTrees: false, showLabels: false, focusX: 163.5, focusZ: 72.8, targetHeight: 16.5 }}
              />
            </Folder>
          </Folder>
        </Folder>
      </Folder>
    </Folder>
    <Composition
      id="VastSpaceQuietVoid"
      component={VastSpaceStudyScene}
      durationInFrames={FLIGHT_DURATION * 30}
      fps={30}
      width={1080}
      height={1920}
      calculateMetadata={calculateVastSpaceMetadata}
      defaultProps={{"outputWidth":1080,"outputHeight":1920,"outputFps":30,"variant":"balanced","cameraDesign":"broadcast","design":"quiet-void"}}
    />
    <Composition
      id="VastSpaceRemoteGalaxy"
      component={VastSpaceStudyScene}
      durationInFrames={FLIGHT_DURATION * 30}
      fps={30}
      width={1080}
      height={1920}
      calculateMetadata={calculateVastSpaceMetadata}
      defaultProps={{"outputWidth":1080,"outputHeight":1920,"outputFps":30,"variant":"balanced","cameraDesign":"broadcast","design":"remote-galaxy"}}
    />
    <Composition
      id="VastSpaceStellarDrift"
      component={VastSpaceStudyScene}
      durationInFrames={FLIGHT_DURATION * 30}
      fps={30}
      width={1080}
      height={1920}
      calculateMetadata={calculateVastSpaceMetadata}
      defaultProps={{"outputWidth":1080,"outputHeight":1920,"outputFps":30,"variant":"balanced","cameraDesign":"broadcast","design":"stellar-drift"}}
    />
    <Composition
      id="FrogVoyagerPortraitSafeArea"
      component={FrogVoyagerPortraitSafeAreaScene}
      durationInFrames={FLIGHT_DURATION * 30}
      fps={30}
      width={1080}
      height={1920}
      calculateMetadata={calculateFrogVoyagerMetadata}
      defaultProps={{
        outputWidth: 1080,
        outputHeight: 1920,
        outputFps: 30,
        variant: "balanced",
        cameraDesign: "broadcast",
      }}
    />
    <Composition
      id="FrogVoyagerPortraitMotionBlur"
      component={FrogVoyagerMotionBlurTimelineScene}
      durationInFrames={FLIGHT_DURATION * 30}
      fps={30}
      width={1080}
      height={1920}
      calculateMetadata={calculateFrogVoyagerMetadata}
      defaultProps={{
        outputWidth: 1080,
        outputHeight: 1920,
        outputFps: 30,
        variant: "balanced",
        cameraDesign: "broadcast",
      }}
    />
    <Composition
      id="FrogVoyagerPortrait"
      component={FrogVoyagerTimelineScene}
      durationInFrames={FLIGHT_DURATION * 30}
      fps={30}
      width={1080}
      height={1920}
      calculateMetadata={calculateFrogVoyagerMetadata}
      defaultProps={{
        outputWidth: 1080,
        outputHeight: 1920,
        outputFps: 30,
        variant: "balanced",
        cameraDesign: "broadcast",
      }}
    />
    <Composition
      id="FrogVoyagerMotionBlur"
      component={FrogVoyagerMotionBlurTimelineScene}
      durationInFrames={FLIGHT_DURATION * 30}
      fps={30}
      width={1920}
      height={1080}
      calculateMetadata={calculateFrogVoyagerMetadata}
      defaultProps={{
        outputWidth: 1920,
        outputHeight: 1080,
        outputFps: 30,
        variant: "balanced",
        cameraDesign: "broadcast",
      }}
    />
    <Composition
      id="FrogVoyager"
      component={FrogVoyagerTimelineScene}
      durationInFrames={FLIGHT_DURATION * 30}
      fps={30}
      width={1920}
      height={1080}
      calculateMetadata={calculateFrogVoyagerMetadata}
      defaultProps={{
        outputWidth: 1920,
        outputHeight: 1080,
        outputFps: 30,
        variant: "balanced",
        cameraDesign: "broadcast",
      }}
    />
    <Composition
      id="PlushFrogRig"
      component={FrogRigScene}
      durationInFrames={240}
      fps={30}
      width={1920}
      height={1080}
      calculateMetadata={calculateFrogMetadata}
      defaultProps={{
        outputWidth: 1920,
        outputHeight: 1080,
        outputFps: 30,
        pose: "wave",
        showRibbon: true,
      }}
    />
    <Composition
      id="ClawdRig"
      component={ClawdRigScene}
      durationInFrames={228}
      fps={30}
      width={1080}
      height={1080}
      defaultProps={{seated:false,cameraYaw:0}}
    />
    <Composition
      id="CapeStudentRig"
      component={CapeStudentRigScene}
      durationInFrames={252}
      fps={30}
      width={1080}
      height={1080}
      defaultProps={{seated:false,wave:false,cameraYaw:0.12}}
    />
    <Composition
      id="Voyager1"
      component={VoyagerScene}
      durationInFrames={240}
      fps={30}
      width={1920}
      height={1080}
      calculateMetadata={calculateVoyagerMetadata}
      defaultProps={{
        outputWidth: 1920,
        outputHeight: 1080,
        outputFps: 30,
        showCaption: true,
      }}
    />
    <Composition
      id="ImpactStudy"
      component={Movie}
      durationInFrames={240}
      fps={30}
      width={1920}
      height={1080}
      calculateMetadata={calculateMetadata}
      defaultProps={{
        title: "MOTION\nHAS MASS",
        subtitle: "A PHYSICS-AWARE 3D FILM",
        gravity: 9.81,
        restitution: 0.72,
        friction: 0.38,
        outputWidth: 1920,
        outputHeight: 1080,
        outputFps: 30,
      }}
    />
  </>
);
