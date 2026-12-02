import { useContext } from "react";
import { MenuContext } from "../context/MenuContext.js";
import homescreen from "../assets/delphiafit-home-approved.webp";
import menuImage from "../assets/menu.png";

export default function Home() {
  const { setMenuOpen } = useContext(MenuContext);

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundImage: `url(${homescreen})`,
        backgroundSize: "contain",
        backgroundColor: "#000",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        color: "white",
        position: "relative"
      }}
    >
      <img
        src={menuImage}
        alt="Menu"
        onClick={() => setMenuOpen(true)}
        style={{
          position: "fixed",
          top: 20,
          left: 20,
          width: 120,
          height: 120,
          objectFit: "contain",
          backgroundColor: "#000",
          cursor: "pointer",
          zIndex: 20
        }}
      />
    </div>
  );
}
