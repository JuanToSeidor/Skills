"use client";

import React from "react";
import CrestoneSimulationGame from "@/components/crestone-sim/CrestoneSimulationGame";

export default function CrestoneSimulationPage() {
  const mission = {
    title: "Create your first Source",
    description: "Create a new source connection with the following details:",
    requirements: [
      { key: "name", label: "Name connection", expected: "TestAPI" },
      { key: "dataSource", label: "Data source", expected: "MySQL", iconName: "mySQL", useBrand: true },
      { key: "hostAddress", label: "Host address", expected: "api.test.com" },
      { key: "portNumber", label: "Port number", expected: "443" },
      { key: "userName", label: "User name", expected: "admin" },
      { key: "password", label: "Password", expected: "secret123" },
    ]
  };

  return (
    <div className="h-[calc(100vh-4rem)] p-4">
      <CrestoneSimulationGame mission={mission} />
    </div>
  );
}
