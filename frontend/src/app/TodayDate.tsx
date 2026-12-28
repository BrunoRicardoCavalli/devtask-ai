"use client";

import { useState, useEffect } from "react";

export default function TodayDate() {
  const [today, setToday] = useState("");

  useEffect(() => {
    const updateToday = () => {
        setToday(
            new Date().toLocaleDateString("pt-BR", {
                day: "numeric",
                month: "long",
                year: "numeric",
            })
        );
    };

    updateToday();
  }, []);

  return <span className="today">{today}</span>;
}
