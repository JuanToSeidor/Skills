import React from "react";
import { CaralIcon, Icons, Brand } from "iconcaral2";
import { Button } from "caralstable";

export type NavbarTab = "Connections" | "Nodos" | "Jobs" | "Information" | "Usage" | "Settings" | "Help";

interface CrestoneNavbarProps {
  activeTab?: NavbarTab;
}

export default function CrestoneNavbar({ activeTab = "Connections" }: CrestoneNavbarProps) {
  const tabs: { label: NavbarTab; iconName: Icons }[] = [
    { label: "Connections", iconName: "cube" as Icons },
    { label: "Nodos", iconName: "cubeInCube" as Icons },
    { label: "Jobs", iconName: "network" as Icons },
    { label: "Information", iconName: "charScreen" as Icons },
    { label: "Usage", iconName: "chartSimple" as Icons },
    { label: "Settings", iconName: "gear" as Icons },
    { label: "Help", iconName: "book" as Icons },
  ];

  return (
    <div className="bg-[#07153a] flex items-center justify-between p-[10px] w-full shrink-0">
      {/* Left section: Hamburger menu & Logo icon */}
      <div className="flex gap-[10px] items-center">
        <button className="flex items-center justify-center size-[24px] text-white">
          <CaralIcon name={"menu" as Icons} size={24} color="currentColor" />
        </button>
        <div className="size-[50px] flex items-center justify-center text-white bg-seidor-Hard">
          <CaralIcon name={"Crestone" as Icons} size={40} color="currentColor" />
        </div>
      </div>

      {/* Middle section: Tabs */}
      <div className="flex gap-[10px] items-center justify-center overflow-x-auto no-scrollbar">
        {tabs.map((tab) => {
          const isActive = tab.label === activeTab;
          return (
            <Button
              key={tab.label}
              variant={isActive ? "default" : "light"}
              size={"md"}
              className="rounded-lg"
              iconName={tab.iconName}
            >
              <span className="font-['Poppins',sans-serif] leading-[24px] text-[16px] whitespace-nowrap">
                {tab.label === "Connections" ? "Conections" : tab.label}
              </span>
            </Button>
          );
        })}
      </div>

      {/* Right section: User Profile */}
      <div className="flex gap-[20px] items-center">
        <div className="bg-[#f88a00] flex flex-col items-center justify-center rounded-full size-[33px]">
          <span className="font-bold text-white text-[12px]">MW</span>
        </div>
        <button className="flex items-center justify-center size-[24px] text-white">
          <CaralIcon name={"message" as Icons} size={24} color="currentColor" />
        </button>
      </div>
    </div>
  );
}
