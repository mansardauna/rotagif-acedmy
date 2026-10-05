"use client";

import React from "react";
import PartnerHero from "./PartnerHero";
import PartnerInfo from "./PartnerInfo";

import Collaboration from "./Collaboration";
import PartnerFormSection from "./PartnerFormSection";

const Partner = () => {
  return (
    <div className="flex flex-col">
      <PartnerHero />
      <PartnerInfo />
     <Collaboration/>
      <PartnerFormSection />
    </div>
  );
};

export default Partner;
