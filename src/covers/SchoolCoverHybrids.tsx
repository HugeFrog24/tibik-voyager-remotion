import { AbsoluteFill, Img, Interactive, staticFile } from "remotion";

const asset = (name: string) => staticFile(`thumbnail-assets/${name}`);

/** 06: the scene coverage of 04, with the bright flyer palette. */
export const SchoolCoverYellowCollage = () => (
  <AbsoluteFill style={{ backgroundColor: "#ffd34b" }}>
    <div
      style={{
        position: "absolute",
        inset: 0,
        clipPath: "polygon(0 0,100% 0,100% 49.5%,0 61%)",
      }}
    >
      <Img
        name="06 oblique facade and stairs"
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
        name="06 Tibik at collage size"
        src={asset("tibik.png")}
        style={{
          position: "absolute",
          left: -58,
          top: 610,
          width: 470,
          height: 627,
          objectFit: "contain",
          filter:
            "drop-shadow(4px 0 0 #fff6dd) drop-shadow(-4px 0 0 #fff6dd) drop-shadow(0 4px 0 #fff6dd) drop-shadow(0 -4px 0 #fff6dd) drop-shadow(8px 10px 0 rgba(17,45,66,.2))",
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
        name="06 full-width performer stage scene"
        src={asset("stage-selected.png")}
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
      <path d="M-20 1176L1100 946" stroke="#112d42" strokeWidth={6} />
    </svg>
    <Interactive.Div
      name="06 LBZ title"
      style={{
        position: "absolute",
        left: 70,
        top: 250,
        fontFamily: "Atkinson Cover",
        fontWeight: 700,
        fontSize: 254,
        lineHeight: 0.95,
        color: "#112d42",
        letterSpacing: -8,
      }}
    >
      LBZ
    </Interactive.Div>
    <Interactive.Div
      name="06 HALLE locator"
      style={{
        position: "absolute",
        right: 68,
        top: 318,
        padding: "12px 26px 8px",
        borderRadius: 16,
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

/** 07: two large overlapping photo prints with a smaller foreground Tibik. */
export const SchoolCoverPhotoPrints = () => (
  <AbsoluteFill style={{ backgroundColor: "#ffd34b" }}>
    <div
      style={{
        position: "absolute",
        left: 36,
        top: 520,
        width: 976,
        height: 660,
        border: "16px solid #fff6dd",
        borderRadius: 16,
        overflow: "hidden",
        rotate: "2deg",
        boxShadow: "0 14px 0 rgba(17,45,66,.2)",
      }}
    >
      <Img
        name="07 wide facade photo print"
        src={asset("facade-collage.png")}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: "50% 50%",
        }}
      />
    </div>
    <div
      style={{
        position: "absolute",
        left: 56,
        top: 1120,
        width: 944,
        height: 650,
        border: "16px solid #fff6dd",
        borderRadius: 16,
        overflow: "hidden",
        rotate: "-3deg",
        boxShadow: "0 14px 0 rgba(17,45,66,.2)",
      }}
    >
      <Img
        name="07 wide performer stage photo print"
        src={asset("stage.png")}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: "50% 60%",
        }}
      />
    </div>
    <Img
      name="07 Tibik at collage size"
      src={asset("tibik.png")}
      style={{
        position: "absolute",
        left: -58,
        top: 610,
        width: 470,
        height: 627,
        objectFit: "contain",
        filter:
          "drop-shadow(4px 0 0 #fff6dd) drop-shadow(-4px 0 0 #fff6dd) drop-shadow(0 4px 0 #fff6dd) drop-shadow(0 -4px 0 #fff6dd) drop-shadow(8px 10px 0 rgba(17,45,66,.2))",
      }}
    />
    <Interactive.Div
      name="07 LBZ title"
      style={{
        position: "absolute",
        left: 70,
        top: 250,
        fontFamily: "Atkinson Cover",
        fontWeight: 700,
        fontSize: 254,
        lineHeight: 0.95,
        color: "#112d42",
        letterSpacing: -8,
      }}
    >
      LBZ
    </Interactive.Div>
    <Interactive.Div
      name="07 HALLE locator"
      style={{
        position: "absolute",
        right: 68,
        top: 318,
        padding: "12px 26px 8px",
        borderRadius: 16,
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
