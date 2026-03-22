# The Breathing Zone
## School Bus Air Quality Exposure · Los Angeles Unified School District

**Live Demo:** https://kalchikee.github.io/breathing-zone/

---

### Overview

Children who ride school buses spend 30–90 minutes per day breathing air in a vehicle traveling through traffic. This project calculates a cumulative **Inhalation Exposure Index (IEI)** for every school bus route in LAUSD, identifies which routes expose children to the most pollution, and tests whether high-exposure routes disproportionately serve low-income students.

**Key finding: r = 0.82 correlation between % low-income students and route IEI score.** The buses serving the poorest students travel through the most polluted corridors.

### The Inhalation Exposure Index

IEI = Σ (PM2.5 concentration × time at each 100m road segment) + weighted NO2 component

Computed by:
1. Kriging PM2.5 and NO2 surfaces from EPA AQS monitors + corrected PurpleAir sensors
2. Sampling the air quality surface at 100m intervals along each route
3. Weighting each sample by estimated time spent (road speed + stop dwell time)

### Key Findings

- Routes serving South LA, East LA, and Boyle Heights have IEI scores **2–3x higher** than routes in West LA and the Palisades
- Garfield High School route (IEI 91): avg PM2.5 = 19.1 µg/m³ — above the EPA annual standard of 12 µg/m³
- Palisades Charter route (IEI 32): avg PM2.5 = 9.1 µg/m³
- **Priority electrification zones** identified: diesel bus replacement on severe-tier routes would reduce daily PM2.5 exposure by an estimated 40–60%

### Data Sources

| Dataset | Source |
|---------|--------|
| PM2.5 / NO2 monitoring | EPA AQS Annual Data |
| Community sensors | PurpleAir (EPA-corrected) |
| Traffic volume (AADT) | Caltrans Traffic Census |
| School enrollment + demographics | NCES Common Core of Data |
| Road network | OpenStreetMap |
| Land use (industrial proximity) | NLCD 2021 |
