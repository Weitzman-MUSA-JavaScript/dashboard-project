# Philadelphia firearm-violence burden and community conditions

[Open the dashboard](https://frogzorz.github.io/dashboard-project/)

Jamie Song, MPH · MUSA 6110 · Fall 2026 · Professor Mjumbe Poe

AI assistance was used to draft and edit portions of this README.

Philadelphia experienced a [citywide decline in firearm violence after a COVID-era surge](https://www.phila.gov/2026-06-05-june-is-gun-violence-awareness-month-heres-whats-happening-in-philly/), but the decline was uneven across the city, with potential implications for health disparities. I built this dashboard to help city planners and community advocates explore how firearm assault injury patterns changed across Philadelphia and compare social, economic, and demographic conditions across groups of census tracts. For example, how does social vulnerability differ between tracts where injury rates stayed elevated and those where rates fell below the historical benchmark?

## What you can do with the dashboard

At a community meeting held at West Philadelphia High School, a city planner can look up the school’s address and compare the census tract where everyone is gathered with Tract 85, just to the west. In the school’s tract, recorded firearm assault injuries fell from 15 in 2020–2022 to one in 2023–2025, and the rate dropped below the historical benchmark. In Tract 85, recorded injuries fell from 42 to 33, and the rate remained above the benchmark.

With both tracts on the map, the planner can ask outreach teams which blocks they reach on either side of the boundary and invite residents to share where they’ve had trouble finding support.

### Citywide comparison by injury group

You can use this section to compare poverty rates, racial and ethnic composition, and the [2022 CDC/ATSDR Social Vulnerability Index](https://www.atsdr.cdc.gov/place-health/media/pdfs/2025/01/SVI2022Documentation.pdf) across the tract groups. Choose one measure at a time from the dropdown. Each bar summarizes the available data for one group across Philadelphia, even when you’ve selected a single tract on the map.

## How census tracts are grouped

The dashboard groups Philadelphia’s 2020 Census tracts by whether their annualized shooting-victim rates met the same historical benchmark in 2020–2022 and 2023–2025.

For each tract and period, the analysis divides the number of recorded shooting victims by the number of years in the period and by the tract’s 2020–2024 American Community Survey residential population estimate, then multiplies by 10,000. The analysis uses the same population estimate for all periods and includes fatal and nonfatal shooting-victim records identified as non-officer-involved. The rates describe shootings by where they occurred, scaled to the tract’s residential population.

The historical cutoff is the 75th percentile of annualized tract rates during 2015–2019, approximately 13.52 shooting victims per 10,000 residents per year. Each eligible tract contributes equally to the baseline distribution, including tracts with zero recorded victims. Both comparison periods use the same unrounded cutoff, so the share of tracts classified as elevated can change over time.

| Dashboard group | 2020–2022 rate | 2023–2025 rate | Tracts |
|---|---|---|---:|
| Persistently elevated | At or above the cutoff | At or above the cutoff | 71 |
| Previously elevated | At or above the cutoff | Below the cutoff | 75 |
| Newly elevated | Below the cutoff | At or above the cutoff | 1 |
| Consistently below | Below the cutoff | Below the cutoff | 240 |
| Unavailable | Rate unavailable in either period | | 21 |

*Note: A rate is unavailable for a designated Census special-use tract or a tract with a missing or zero residential population estimate. All 21 unavailable tracts in this release are special-use tracts. Their boundaries and recorded counts remain visible, and the community comparisons use the four classified groups.*

A tract can experience a substantial decline and still be persistently elevated if both rates meet the cutoff. Read the group label alongside the counts and rates for both periods, especially where a few additional injuries can move a tract across the cutoff. The newly elevated group describes a single tract.

## Data

The dashboard uses 2020 Census tract boundaries for Philadelphia and joins the datasets by census tract GEOID.

- Philadelphia Police Department shooting-victim records come from a May 21, 2026 extract. The records establish the 2015–2019 baseline and supply the counts for the two comparison periods, 2020–2022 and 2023–2025. [OpenDataPhilly Shooting Victims dataset](https://opendataphilly.org/datasets/shooting-victims/)
- The 2020–2024 American Community Survey five-year estimates provide the population denominators and measures of community conditions, including poverty, rent burden, and household vehicle access. [U.S. Census Bureau ACS detailed tables](https://api.census.gov/data/2024/acs/acs5.html)
- The CDC/ATSDR 2022 Social Vulnerability Index provides national tract ranks for the overall index and its four themes. The index uses 2018–2022 ACS data. [SVI national data](https://svi.cdc.gov/Documents/Data/2022/csv/states/SVI_2022_US.csv) · [SVI documentation](https://www.atsdr.cdc.gov/place-health/media/pdfs/2025/01/SVI2022Documentation.pdf)

Download the [tract indicators](data/tract_indicators.csv), [group summaries with pooled ACS estimates and population-weighted SVI ranks](data/population_group_summaries.csv), or [typical-tract group summaries](data/group_summaries.csv). The [data dictionary](DATA-DICTIONARY.md) describes the measures and file structure.

## Run locally

From the dashboard directory, start a local server.

```sh
python3 -m http.server 8002 --bind 127.0.0.1
```

Open <http://127.0.0.1:8002/>. The Leaflet dashboard loads the R-generated data included in this repository.
