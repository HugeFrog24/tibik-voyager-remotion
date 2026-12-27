import { loadFont } from "@remotion/fonts";
import { AbsoluteFill, Img, Interactive, staticFile } from "remotion";

loadFont({
  family: "Atkinson Cover",
  url: staticFile("thumbnail-assets/AtkinsonHyperlegible-Bold.ttf"),
  weight: "700",
});

const asset = (name: string) => staticFile(`thumbnail-assets/${name}`);

export const SchoolCoverFacade = () => (
  <AbsoluteFill style={{ backgroundColor: "#112d42" }}>
    <Interactive.Div
      name="LBZ title"
      style={{
        position: "absolute",
        left: 70,
        top: 250,
        fontFamily: "Atkinson Cover",
        fontWeight: 700,
        fontSize: 254,
        lineHeight: 0.95,
        color: "#fff6dd",
        letterSpacing: -8,
      }}
    >
      LBZ
    </Interactive.Div>
    <Interactive.Div
      name="HALLE locator"
      style={{
        position: "absolute",
        right: 68,
        top: 318,
        padding: "12px 26px 8px",
        borderRadius: 16,
        backgroundColor: "#ffd34b",
        color: "#112d42",
        fontFamily: "Atkinson Cover",
        fontWeight: 700,
        fontSize: 110,
        lineHeight: 1,
      }}
    >
      HALLE
    </Interactive.Div>
    <Img
      name="Recognizable mural and stairs"
      src={asset("facade.png")}
      style={{
        position: "absolute",
        left: -48,
        top: 478,
        width: 1176,
        height: 810,
        objectFit: "cover",
        maskImage: "linear-gradient(180deg,#000 0%,#000 82%,transparent 100%)",
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 80,
        top: 1120,
        width: 540,
        height: 540,
        borderRadius: "50%",
        backgroundColor: "#ffd34b",
      }}
    />
    <Img
      name="Tibik waving"
      src={asset("tibik.png")}
      style={{
        position: "absolute",
        left: -20,
        top: 910,
        width: 690,
        height: 920,
        objectFit: "contain",
        filter: "drop-shadow(0 16px 12px rgba(0,0,0,.2))",
      }}
    />
  </AbsoluteFill>
);

export const SchoolCoverMap = () => (
  <AbsoluteFill style={{ backgroundColor: "#fff4d8" }}>
    <Interactive.Div
      name="HALLE title"
      style={{
        position: "absolute",
        left: 64,
        top: 240,
        fontFamily: "Atkinson Cover",
        fontWeight: 700,
        fontSize: 222,
        lineHeight: 1,
        color: "#122e43",
        letterSpacing: -7,
      }}
    >
      HALLE
    </Interactive.Div>
    <div
      style={{
        position: "absolute",
        left: 44,
        top: 505,
        width: 992,
        height: 1060,
        borderRadius: 60,
        backgroundColor: "#173a4e",
        overflow: "hidden",
      }}
    >
      <Img
        name="Data-derived campus map"
        src={asset("campus-map.svg")}
        style={{ width: "100%", height: "100%", objectFit: "cover" }}
      />
    </div>
    <Interactive.Div
      name="LBZ marker label"
      style={{
        position: "absolute",
        left: 90,
        top: 570,
        padding: "12px 25px 6px",
        borderRadius: 18,
        backgroundColor: "#ffd34b",
        color: "#122e43",
        fontFamily: "Atkinson Cover",
        fontWeight: 700,
        fontSize: 138,
        lineHeight: 1,
      }}
    >
      LBZ
    </Interactive.Div>
    <Img
      name="Tibik beside the map"
      src={asset("tibik.png")}
      style={{
        position: "absolute",
        left: 485,
        top: 1055,
        width: 600,
        height: 800,
        objectFit: "contain",
        filter: "drop-shadow(0 14px 12px rgba(0,0,0,.22))",
      }}
    />
  </AbsoluteFill>
);

export const SchoolCoverPortrait = () => (
  <AbsoluteFill style={{ backgroundColor: "#ffd34b" }}>
    <Interactive.Div
      name="LBZ title"
      style={{
        position: "absolute",
        left: 68,
        top: 242,
        fontFamily: "Atkinson Cover",
        fontWeight: 700,
        fontSize: 274,
        lineHeight: 1,
        letterSpacing: -9,
        color: "#112d42",
      }}
    >
      LBZ
    </Interactive.Div>
    <div
      style={{
        position: "absolute",
        left: 538,
        top: 550,
        width: 474,
        height: 700,
        borderRadius: 48,
        overflow: "hidden",
        border: "14px solid #fff6dd",
        rotate: "5deg",
        boxShadow: "0 20px 0 rgba(17,45,66,.15)",
      }}
    >
      <Img
        name="School landmark card"
        src={asset("facade.png")}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: "50% 50%",
          scale: "1.15",
          transformOrigin: "50% 60%",
        }}
      />
    </div>
    <Img
      name="Large friendly Tibik portrait"
      src={asset("tibik.png")}
      style={{
        position: "absolute",
        left: -300,
        top: 545,
        width: 1250,
        height: 1667,
        objectFit: "contain",
        filter: "drop-shadow(14px 18px 0 rgba(17,45,66,.15))",
      }}
    />
    <Interactive.Div
      name="HALLE locator"
      style={{
        position: "absolute",
        left: 640,
        top: 1300,
        padding: "12px 18px 8px",
        borderRadius: 18,
        backgroundColor: "#fff6dd",
        color: "#112d42",
        fontFamily: "Atkinson Cover",
        fontWeight: 700,
        fontSize: 110,
        lineHeight: 1,
      }}
    >
      HALLE
    </Interactive.Div>
  </AbsoluteFill>
);

export const SchoolCoverCollage = () => (
  <AbsoluteFill style={{ backgroundColor: "#112d42" }}>
    <div
      style={{
        position: "absolute",
        inset: 0,
        clipPath: "polygon(0 0,100% 0,100% 49.5%,0 61%)",
      }}
    >
      <Img
        name="LBZ exterior half"
        src={asset("facade-collage.png")}
        style={{
          position: "absolute",
          left: 0,
          top: 478,
          width: 1080,
          height: 700,
          objectFit: "cover",
        }}
      />
      <Img
        name="Tibik in front of the LBZ"
        src={asset("tibik.png")}
        style={{
          position: "absolute",
          left: -58,
          top: 610,
          width: 470,
          height: 627,
          objectFit: "contain",
          filter: "drop-shadow(8px 10px 0 rgba(17,45,66,.2))",
        }}
      />
    </div>
    <div
      style={{
        position: "absolute",
        inset: 0,
        clipPath: "polygon(0 61%,100% 49.5%,100% 100%,0 100%)",
      }}
    >
      <Img
        name="Cape performer on the Aula stage"
        src={asset("stage.png")}
        style={{
          position: "absolute",
          left: 0,
          top: 950,
          width: 1080,
          height: 900,
          objectFit: "cover",
          objectPosition: "50% 50%",
        }}
      />
    </div>
    <svg
      viewBox="0 0 1080 1920"
      width={1080}
      height={1920}
      style={{ position: "absolute", inset: 0 }}
      aria-hidden="true"
    >
      <path d="M-20 1176L1100 946" stroke="#fff6dd" strokeWidth={28} />
      <path d="M-20 1176L1100 946" stroke="#ffd34b" strokeWidth={8} />
    </svg>
    <Interactive.Div
      name="LBZ title"
      style={{
        position: "absolute",
        left: 70,
        top: 250,
        fontFamily: "Atkinson Cover",
        fontWeight: 700,
        fontSize: 254,
        lineHeight: 0.95,
        color: "#fff6dd",
        letterSpacing: -8,
      }}
    >
      LBZ
    </Interactive.Div>
    <Interactive.Div
      name="HALLE locator"
      style={{
        position: "absolute",
        right: 68,
        top: 318,
        padding: "12px 26px 8px",
        borderRadius: 16,
        backgroundColor: "#ffd34b",
        color: "#112d42",
        fontFamily: "Atkinson Cover",
        fontWeight: 700,
        fontSize: 110,
        lineHeight: 1,
      }}
    >
      HALLE
    </Interactive.Div>
  </AbsoluteFill>
);

/** Fifth option: the Portrait's bright flyer treatment with two scene cards. */
export const SchoolCoverRemix = () => (
  <AbsoluteFill style={{ backgroundColor: "#ffd34b" }}>
    <div
      style={{
        position: "absolute",
        left: 610,
        top: 1090,
        width: 470,
        height: 640,
        borderRadius: "44% 56% 40% 60%",
        backgroundColor: "#30b9bb",
        rotate: "-9deg",
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 525,
        top: 555,
        width: 490,
        height: 640,
        borderRadius: 42,
        overflow: "hidden",
        border: "14px solid #fff6dd",
        rotate: "5deg",
        boxShadow: "0 18px 0 rgba(17,45,66,.18)",
      }}
    >
      <Img
        name="Remix school landmark card"
        src={asset("facade-collage.png")}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: "50% 50%",
        }}
      />
    </div>
    <Img
      name="Remix large Tibik sticker"
      src={asset("tibik.png")}
      style={{
        position: "absolute",
        left: -300,
        top: 545,
        width: 1250,
        height: 1667,
        objectFit: "contain",
        filter:
          "drop-shadow(10px 0 0 #fff6dd) drop-shadow(-10px 0 0 #fff6dd) drop-shadow(0 10px 0 #fff6dd) drop-shadow(0 -10px 0 #fff6dd) drop-shadow(12px 18px 0 rgba(17,45,66,.2))",
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 580,
        top: 1210,
        width: 440,
        height: 550,
        borderRadius: 24,
        overflow: "hidden",
        border: "14px solid #fff6dd",
        rotate: "-6deg",
        boxShadow: "14px 18px 0 rgba(17,45,66,.2)",
      }}
    >
      <Img
        name="Remix rectangular performer scene sticker"
        src={asset("stage.png")}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: "50% 50%",
        }}
      />
    </div>
    <Interactive.Div
      name="Remix LBZ title"
      style={{
        position: "absolute",
        left: 68,
        top: 242,
        fontFamily: "Atkinson Cover",
        fontWeight: 700,
        fontSize: 274,
        lineHeight: 1,
        letterSpacing: -9,
        color: "#112d42",
      }}
    >
      LBZ
    </Interactive.Div>
    <Interactive.Div
      name="Remix HALLE locator"
      style={{
        position: "absolute",
        right: 68,
        top: 340,
        padding: "12px 18px 8px",
        borderRadius: 18,
        backgroundColor: "#fff6dd",
        color: "#112d42",
        fontFamily: "Atkinson Cover",
        fontWeight: 700,
        fontSize: 110,
        lineHeight: 1,
      }}
    >
      HALLE
    </Interactive.Div>
  </AbsoluteFill>
);
