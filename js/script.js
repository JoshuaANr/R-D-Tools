const triggers = document.querySelectorAll(".mega-trigger");

triggers.forEach(trigger => {

  let timeout;

  trigger.addEventListener("mouseenter", () => {

    clearTimeout(timeout);

    const menu = trigger.querySelector(".mega-menu");

    menu.style.visibility = "visible";
    menu.style.opacity = "1";
    menu.style.transform = "translateY(0px)";
  });

  trigger.addEventListener("mouseleave", () => {

    const menu = trigger.querySelector(".mega-menu");

    timeout = setTimeout(() => {

      menu.style.opacity = "0";
      menu.style.transform = "translateY(-12px)";

      setTimeout(() => {
        menu.style.visibility = "hidden";
      }, 300);

    }, 150);

  });

});

const accordionItems = document.querySelectorAll('.accordion-item');

accordionItems.forEach(item => {

    const header = item.querySelector('.accordion-header');

    header.addEventListener('click', () => {

        const isOpen = item.classList.contains('active');

        accordionItems.forEach(acc => {
            acc.classList.remove('active');
        });

        if (!isOpen) {
            item.classList.add('active');
        }

    });

});



/* =====================================================
   SAMPLE IMPACT ANALYZER
===================================================== */

document.addEventListener("DOMContentLoaded", function () {

    const analyzer = document.getElementById("sample-analyzer");

    if (!analyzer) return;

    const modeButtons = document.querySelectorAll(".analysis-mode-button");

    const historicalData = document.getElementById("historicalData");
    const datasetName = document.getElementById("datasetName");
    const decimalPrecision = document.getElementById("decimalPrecision");
    const precisionField = document.getElementById("precisionField");

    const datasetTitle = document.getElementById("datasetTitle");
    const formatHelper = document.getElementById("formatHelper");
    const validSampleCount = document.getElementById("validSampleCount");
    const datasetError = document.getElementById("datasetError");

    const analyzeDatasetButton = document.getElementById("analyzeDatasetButton");
    const loadExampleButton = document.getElementById("loadExampleButton");
    const clearDatasetButton = document.getElementById("clearDatasetButton");

    const emptyAnalysis = document.getElementById("emptyAnalysis");
    const analysisResults = document.getElementById("analysisResults");
    const overallStatus = document.getElementById("overallStatus");

    const newSampleValue = document.getElementById("newSampleValue");
    const newSampleLabel = document.getElementById("newSampleLabel");
    const newSampleHelper = document.getElementById("newSampleHelper");
    const newSampleError = document.getElementById("newSampleError");

    const evaluateNewSampleButton =
        document.getElementById("evaluateNewSampleButton");

    const addNewSampleButton =
        document.getElementById("addNewSampleButton");

    const newSampleEmpty = document.getElementById("newSampleEmpty");
    const newSampleResults = document.getElementById("newSampleResults");

    let currentMode = "bolus";
    let currentDataset = [];
    let lastEvaluatedSample = null;

    const storageKeys = {
        bolus: "sampleAnalyzerBolusData",
        occlusion: "sampleAnalyzerOcclusionData",
        bolusName: "sampleAnalyzerBolusName",
        occlusionName: "sampleAnalyzerOcclusionName"
    };

    /* =====================================================
       MODES
    ===================================================== */

    modeButtons.forEach(function (button) {

        button.addEventListener("click", function () {

            saveCurrentDataset();

            modeButtons.forEach(function (item) {
                item.classList.remove("active");
            });

            button.classList.add("active");

            currentMode = button.dataset.analysisMode;

            configureMode();
            loadSavedDataset();
            resetDisplayedAnalysis();
            updateValidSampleCount();

        });

    });

    function configureMode() {

        datasetError.textContent = "";
        newSampleError.textContent = "";
        newSampleValue.value = "";
        addNewSampleButton.disabled = true;
        lastEvaluatedSample = null;

        if (currentMode === "bolus") {

            datasetTitle.textContent = "Bolus Dataset";

            formatHelper.textContent =
                "Enter one bolus weight per line. Up to 6 decimals are accepted.";

            historicalData.placeholder =
                "5.001245\n5.008562\n4.995830\n5.002451";

            precisionField.style.display = "block";

            newSampleLabel.textContent = "New bolus weight";

            newSampleValue.placeholder = "Example: 5.004582";

            newSampleHelper.textContent =
                "Enter a value with up to 6 decimal places.";

        } else {

            datasetTitle.textContent = "Occlusion Dataset";

            formatHelper.textContent =
                "Enter one occlusion time per line using HH:MM:SS.";

            historicalData.placeholder =
                "00:12:04\n00:12:08\n00:12:11\n00:12:06";

            precisionField.style.display = "none";

            newSampleLabel.textContent = "New occlusion time";

            newSampleValue.placeholder = "Example: 00:13:00";

            newSampleHelper.textContent =
                "Required format: HH:MM:SS.";

        }

    }

    /* =====================================================
       PARSING
    ===================================================== */

    function parseDataset(showErrors = true) {

        const rawLines = historicalData.value
            .split(/\n|,|;/)
            .map(function (line) {
                return line.trim();
            })
            .filter(Boolean);

        const values = [];
        const invalidValues = [];

        rawLines.forEach(function (value, index) {

            let parsedValue;

            if (currentMode === "bolus") {

                const normalizedValue = value.replace(",", ".");

                if (!/^-?\d+(\.\d{1,6})?$/.test(normalizedValue)) {
                    invalidValues.push(`${index + 1}: ${value}`);
                    return;
                }

                parsedValue = Number(normalizedValue);

            } else {

                parsedValue = timeToSeconds(value);

                if (parsedValue === null) {
                    invalidValues.push(`${index + 1}: ${value}`);
                    return;
                }

            }

            if (Number.isFinite(parsedValue)) {
                values.push(parsedValue);
            }

        });

        if (showErrors) {

            if (invalidValues.length > 0) {

                datasetError.textContent =
                    `Invalid entries: ${invalidValues.slice(0, 4).join(", ")}`
                    + (invalidValues.length > 4 ? "..." : "");

            } else {

                datasetError.textContent = "";

            }

        }

        return {
            values,
            invalidValues
        };

    }

    function parseSingleValue(value) {

        const cleanValue = value.trim();

        if (currentMode === "bolus") {

            const normalizedValue = cleanValue.replace(",", ".");

            if (!/^-?\d+(\.\d{1,6})?$/.test(normalizedValue)) {
                return null;
            }

            return Number(normalizedValue);

        }

        return timeToSeconds(cleanValue);

    }

    function timeToSeconds(timeValue) {

        const match = timeValue.match(/^(\d{1,3}):([0-5]\d):([0-5]\d)$/);

        if (!match) return null;

        const hours = Number(match[1]);
        const minutes = Number(match[2]);
        const seconds = Number(match[3]);

        return (hours * 3600) + (minutes * 60) + seconds;

    }

    function secondsToTime(totalSeconds) {

        const roundedSeconds = Math.round(totalSeconds);

        const hours = Math.floor(roundedSeconds / 3600);
        const minutes = Math.floor((roundedSeconds % 3600) / 60);
        const seconds = roundedSeconds % 60;

        return (
            String(hours).padStart(2, "0") + ":" +
            String(minutes).padStart(2, "0") + ":" +
            String(seconds).padStart(2, "0")
        );

    }

    function formatValue(value) {

        if (!Number.isFinite(value)) return "—";

        if (currentMode === "occlusion") {
            return secondsToTime(value);
        }

        const precision = Number(decimalPrecision.value);

        return value.toFixed(precision);

    }

    function formatStandardDeviation(value) {

        if (currentMode === "occlusion") {

            if (value < 60) {
                return `${value.toFixed(2)} s`;
            }

            return secondsToTime(value);

        }

        return value.toFixed(Number(decimalPrecision.value));

    }

    /* =====================================================
       STATISTICS
    ===================================================== */

    function mean(values) {

        return values.reduce(function (sum, value) {
            return sum + value;
        }, 0) / values.length;

    }

    function sampleStandardDeviation(values) {

        if (values.length < 2) return 0;

        const average = mean(values);

        const squaredDifferences = values.map(function (value) {
            return Math.pow(value - average, 2);
        });

        const variance =
            squaredDifferences.reduce(function (sum, value) {
                return sum + value;
            }, 0) / (values.length - 1);

        return Math.sqrt(variance);

    }

    function median(values) {

        const sorted = [...values].sort(function (a, b) {
            return a - b;
        });

        const middle = Math.floor(sorted.length / 2);

        if (sorted.length % 2 === 0) {
            return (sorted[middle - 1] + sorted[middle]) / 2;
        }

        return sorted[middle];

    }

    function percentile(values, percentileValue) {

        const sorted = [...values].sort(function (a, b) {
            return a - b;
        });

        const position = (sorted.length - 1) * percentileValue;
        const lower = Math.floor(position);
        const upper = Math.ceil(position);
        const weight = position - lower;

        if (upper >= sorted.length) {
            return sorted[lower];
        }

        return (
            sorted[lower] * (1 - weight) +
            sorted[upper] * weight
        );

    }

    function medianAbsoluteDeviation(values) {

        const datasetMedian = median(values);

        const deviations = values.map(function (value) {
            return Math.abs(value - datasetMedian);
        });

        return median(deviations);

    }

    function calculateModifiedZScore(value, values) {

        const datasetMedian = median(values);
        const mad = medianAbsoluteDeviation(values);

        if (mad === 0) {

            const stdDev = sampleStandardDeviation(values);

            if (stdDev === 0) {
                return value === datasetMedian ? 0 : Infinity;
            }

            return (value - mean(values)) / stdDev;

        }

        return 0.6745 * (value - datasetMedian) / mad;

    }

    function calculateZScore(value, values) {

        const average = mean(values);
        const stdDev = sampleStandardDeviation(values);

        if (stdDev === 0) {
            return value === average ? 0 : Infinity;
        }

        return (value - average) / stdDev;

    }

    function getIqrLimits(values) {

        const q1 = percentile(values, 0.25);
        const q3 = percentile(values, 0.75);
        const iqr = q3 - q1;

        return {
            q1,
            q3,
            iqr,
            lower: q1 - (1.5 * iqr),
            upper: q3 + (1.5 * iqr),
            extremeLower: q1 - (3 * iqr),
            extremeUpper: q3 + (3 * iqr)
        };

    }

    /*
       Jarque-Bera screening approximation.

       For 2 degrees of freedom:
       p-value approximation = exp(-JB / 2).

       This is presented as a distribution-risk screen,
       not as a substitute for Minitab normality testing.
    */

    function jarqueBeraTest(values) {

        const n = values.length;

        if (n < 8) {
            return {
                statistic: 0,
                pValue: 1,
                status: "INSUFFICIENT"
            };
        }

        const average = mean(values);

        const deviations = values.map(function (value) {
            return value - average;
        });

        const m2 =
            deviations.reduce(function (sum, value) {
                return sum + Math.pow(value, 2);
            }, 0) / n;

        if (m2 === 0) {
            return {
                statistic: 0,
                pValue: 1,
                status: "STABLE"
            };
        }

        const m3 =
            deviations.reduce(function (sum, value) {
                return sum + Math.pow(value, 3);
            }, 0) / n;

        const m4 =
            deviations.reduce(function (sum, value) {
                return sum + Math.pow(value, 4);
            }, 0) / n;

        const skewness = m3 / Math.pow(m2, 1.5);
        const kurtosis = m4 / Math.pow(m2, 2);

        const statistic =
            (n / 6) *
            (
                Math.pow(skewness, 2) +
                Math.pow(kurtosis - 3, 2) / 4
            );

        const pValue = Math.exp(-statistic / 2);

        return {
            statistic,
            pValue,
            status: pValue < 0.05 ? "RISK" : "STABLE"
        };

    }

    /* =====================================================
       OUTLIER ANALYSIS
    ===================================================== */

    function analyzeObservations(values) {

        const limits = getIqrLimits(values);

        return values.map(function (value, index) {

            const comparisonValues = values.filter(function (_, itemIndex) {
                return itemIndex !== index;
            });

            const modifiedZ = calculateModifiedZScore(
                value,
                comparisonValues.length >= 4 ? comparisonValues : values
            );

            const zScore = calculateZScore(
                value,
                comparisonValues.length >= 4 ? comparisonValues : values
            );

            const outsideIqr =
                value < limits.lower ||
                value > limits.upper;

            const outsideExtremeIqr =
                value < limits.extremeLower ||
                value > limits.extremeUpper;

            const absoluteModifiedZ = Math.abs(modifiedZ);
            const absoluteZScore = Math.abs(zScore);

            let risk = "LOW";

            if (
                outsideExtremeIqr ||
                absoluteModifiedZ >= 5 ||
                absoluteZScore >= 4
            ) {

                risk = "CRITICAL";

            } else if (
                outsideIqr ||
                absoluteModifiedZ >= 3.5 ||
                absoluteZScore >= 3
            ) {

                risk = "HIGH";

            } else if (
                absoluteModifiedZ >= 2.5 ||
                absoluteZScore >= 2
            ) {

                risk = "MODERATE";

            }

            return {
                index,
                value,
                zScore,
                modifiedZ,
                outsideIqr,
                outsideExtremeIqr,
                risk,
                flagged: risk === "HIGH" || risk === "CRITICAL"
            };

        });

    }

    function calculateDatasetRisk(observations) {

        const criticalCount = observations.filter(function (observation) {
            return observation.risk === "CRITICAL";
        }).length;

        const highCount = observations.filter(function (observation) {
            return observation.risk === "HIGH";
        }).length;

        const moderateCount = observations.filter(function (observation) {
            return observation.risk === "MODERATE";
        }).length;

        if (criticalCount > 0) return "CRITICAL";
        if (highCount > 0) return "HIGH";
        if (moderateCount > 0) return "MODERATE";

        return "LOW";

    }

    /* =====================================================
       DATASET ANALYSIS
    ===================================================== */

    function analyzeDataset() {

        const parsedDataset = parseDataset(true);

        if (parsedDataset.invalidValues.length > 0) {
            return;
        }

        if (parsedDataset.values.length < 8) {

            datasetError.textContent =
                "Enter at least 8 valid measurements. Twenty or more are recommended.";

            return;

        }

        currentDataset = parsedDataset.values;

        saveCurrentDataset();

        const observations = analyzeObservations(currentDataset);

        const flaggedObservations = observations.filter(function (observation) {
            return observation.flagged;
        });

        const datasetMean = mean(currentDataset);
        const datasetStdDev = sampleStandardDeviation(currentDataset);
        const minimum = Math.min(...currentDataset);
        const maximum = Math.max(...currentDataset);

        const risk = calculateDatasetRisk(observations);
        const normalityScreen = jarqueBeraTest(currentDataset);

        showDatasetAnalysis({
            values: currentDataset,
            observations,
            flaggedObservations,
            datasetMean,
            datasetStdDev,
            minimum,
            maximum,
            risk,
            normalityScreen
        });

    }

    function showDatasetAnalysis(result) {

        emptyAnalysis.classList.add("hidden");
        analysisResults.classList.remove("hidden");

        const primaryAlert = document.getElementById("primaryAlert");
        const primaryAlertSymbol =
            document.getElementById("primaryAlertSymbol");

        const primaryAlertTitle =
            document.getElementById("primaryAlertTitle");

        const primaryAlertText =
            document.getElementById("primaryAlertText");

        primaryAlert.className =
            `analysis-alert ${result.risk.toLowerCase()}`;

        overallStatus.className =
            `overall-status ${result.risk.toLowerCase()}`;

        overallStatus.textContent = `${result.risk} RISK`;

        if (result.risk === "CRITICAL" || result.risk === "HIGH") {

            primaryAlertSymbol.textContent = "⚠";

            primaryAlertTitle.textContent =
                "Extremely atypical result detected.";

            primaryAlertText.textContent =
                "At least one sample is outside the expected process variation "
                + "and may significantly impact distribution analysis.";

        } else if (result.risk === "MODERATE") {

            primaryAlertSymbol.textContent = "!";

            primaryAlertTitle.textContent =
                "A measurement requires additional review.";

            primaryAlertText.textContent =
                "One or more samples are outside the central grouping, "
                + "but the current evidence is not sufficient to classify "
                + "them as strong outliers.";

        } else {

            primaryAlertSymbol.textContent = "✓";

            primaryAlertTitle.textContent =
                "Dataset appears consistent.";

            primaryAlertText.textContent =
                "No strongly atypical measurements were detected "
                + "using the current screening rules.";

        }

        document.getElementById("summarySampleSize").textContent =
            result.values.length;

        document.getElementById("summaryMean").textContent =
            formatValue(result.datasetMean);

        document.getElementById("summaryStdDev").textContent =
            formatStandardDeviation(result.datasetStdDev);

        document.getElementById("summaryOutliers").textContent =
            result.flaggedObservations.length;

        document.getElementById("summaryRange").textContent =
            `${formatValue(result.minimum)} – ${formatValue(result.maximum)}`;

        document.getElementById("summaryRisk").textContent =
            result.risk;

        document.getElementById("summaryMeanUnit").textContent =
            currentMode === "bolus" ? "Bolus weight" : "Occlusion time";

        document.getElementById("summaryStdDevUnit").textContent =
            currentMode === "bolus" ? "Weight variation" : "Time variation";

        renderDistributionChart(
            result.values,
            result.observations,
            result.minimum,
            result.maximum
        );

        renderFlaggedSamples(result.flaggedObservations);
        renderDatasetHealth(result);

    }

    /* =====================================================
       DISTRIBUTION VISUAL
    ===================================================== */

    function renderDistributionChart(
        values,
        observations,
        minimum,
        maximum
    ) {

        const chart = document.getElementById("distributionChart");

        chart.innerHTML = "";

        const range = maximum - minimum || 1;

        observations.forEach(function (observation, index) {

            const point = document.createElement("button");

            point.type = "button";

            point.className =
                "distribution-point"
                + (observation.flagged ? " flagged" : "");

            const percentage =
                ((observation.value - minimum) / range) * 92 + 4;

            const row = index % 5;

            point.style.left = `${percentage}%`;
            point.style.bottom = `${18 + row * 20}px`;

            point.title =
                `Sample ${index + 1}: ${formatValue(observation.value)}`
                + ` | Modified Z: ${formatScore(observation.modifiedZ)}`
                + ` | Risk: ${observation.risk}`;

            chart.appendChild(point);

        });

        document.getElementById("axisMinimum").textContent =
            formatValue(minimum);

        document.getElementById("axisMedian").textContent =
            `Median: ${formatValue(median(values))}`;

        document.getElementById("axisMaximum").textContent =
            formatValue(maximum);

    }

    function renderFlaggedSamples(flaggedObservations) {

        const list = document.getElementById("flaggedSamplesList");
        const reviewCount = document.getElementById("reviewCount");

        list.innerHTML = "";

        reviewCount.textContent =
            `${flaggedObservations.length} flagged`;

        if (flaggedObservations.length === 0) {

            list.innerHTML = `
                <div class="no-flagged-samples">
                    No observations currently meet the high-risk
                    outlier screening criteria.
                </div>
            `;

            return;

        }

        flaggedObservations.forEach(function (observation) {

            const item = document.createElement("div");

            item.className = "flagged-sample";

            item.innerHTML = `
                <span class="flagged-index">
                    ${String(observation.index + 1).padStart(2, "0")}
                </span>

                <div class="flagged-description">
                    <strong>${formatValue(observation.value)}</strong>

                    <span>
                        Z-Score: ${formatScore(observation.zScore)}
                        · Modified Z: ${formatScore(observation.modifiedZ)}
                    </span>
                </div>

                <span class="flagged-risk">
                    ${observation.risk}
                </span>
            `;

            list.appendChild(item);

        });

    }

    function renderDatasetHealth(result) {

        const flaggedPercentage =
            result.flaggedObservations.length / result.values.length;

        let score = 100;

        score -= Math.round(flaggedPercentage * 100);
        score -= result.risk === "MODERATE" ? 10 : 0;
        score -= result.risk === "HIGH" ? 25 : 0;
        score -= result.risk === "CRITICAL" ? 40 : 0;
        score -= result.normalityScreen.status === "RISK" ? 15 : 0;

        score = Math.max(0, Math.min(100, score));

        document.getElementById("healthScore").textContent = score;

        const title = document.getElementById("datasetHealthTitle");
        const text = document.getElementById("datasetHealthText");

        if (result.risk === "CRITICAL" || result.risk === "HIGH") {

            title.textContent = "Dataset review recommended";

            text.textContent =
                "At least one result may have a meaningful influence on "
                + "variation or distribution characteristics. Review the raw "
                + "data and test conditions before statistical disposition.";

        } else if (result.risk === "MODERATE") {

            title.textContent = "Dataset requires attention";

            text.textContent =
                "The dataset contains a measurement outside the central group. "
                + "Continue monitoring and compare it with protocol requirements.";

        } else {

            title.textContent = "Stable dataset";

            text.textContent =
                "The current measurements show no strong evidence of "
                + "unusually influential observations.";

        }

    }

    /* =====================================================
       NEW SAMPLE EVALUATION
    ===================================================== */

    function evaluateNewSample() {

        newSampleError.textContent = "";

        const parsedDataset = parseDataset(true);

        if (parsedDataset.invalidValues.length > 0) return;

        if (parsedDataset.values.length < 8) {

            newSampleError.textContent =
                "Analyze or enter at least 8 historical samples first.";

            return;

        }

        const sample = parseSingleValue(newSampleValue.value);

        if (sample === null || !Number.isFinite(sample)) {

            newSampleError.textContent =
                currentMode === "bolus"
                    ? "Enter a valid number with up to 6 decimal places."
                    : "Enter a valid time using HH:MM:SS.";

            return;

        }

        currentDataset = parsedDataset.values;
        lastEvaluatedSample = sample;

        const historicalMean = mean(currentDataset);

        const historicalStdDev =
            sampleStandardDeviation(currentDataset);

        const zScore =
            calculateZScore(sample, currentDataset);

        const modifiedZScore =
            calculateModifiedZScore(sample, currentDataset);

        const iqrLimits =
            getIqrLimits(currentDataset);

        const outsideIqr =
            sample < iqrLimits.lower ||
            sample > iqrLimits.upper;

        const outsideExtremeIqr =
            sample < iqrLimits.extremeLower ||
            sample > iqrLimits.extremeUpper;

        const absoluteZ = Math.abs(zScore);
        const absoluteModifiedZ = Math.abs(modifiedZScore);

        let risk = "LOW";

        if (
            outsideExtremeIqr ||
            absoluteModifiedZ >= 5 ||
            absoluteZ >= 4
        ) {

            risk = "CRITICAL";

        } else if (
            outsideIqr ||
            absoluteModifiedZ >= 3.5 ||
            absoluteZ >= 3
        ) {

            risk = "HIGH";

        } else if (
            absoluteModifiedZ >= 2.5 ||
            absoluteZ >= 2
        ) {

            risk = "MODERATE";

        }

        const potentialOutlier =
            risk === "HIGH" || risk === "CRITICAL";

        const deviationPercent =
            historicalMean === 0
                ? 0
                : ((sample - historicalMean) / Math.abs(historicalMean)) * 100;

        const combinedDataset = [...currentDataset, sample];

        const newMean = mean(combinedDataset);
        const newStdDev = sampleStandardDeviation(combinedDataset);

        const stdDevIncrease =
            historicalStdDev === 0
                ? (newStdDev > 0 ? Infinity : 0)
                : ((newStdDev - historicalStdDev) / historicalStdDev) * 100;

        const beforeNormality = jarqueBeraTest(currentDataset);
        const afterNormality = jarqueBeraTest(combinedDataset);

        const normalityChangedToRisk =
            beforeNormality.status !== "RISK" &&
            afterNormality.status === "RISK";

        const impactRisk =
            normalityChangedToRisk ||
            stdDevIncrease >= 25 ||
            potentialOutlier;

        showNewSampleAnalysis({
            sample,
            historicalMean,
            historicalStdDev,
            zScore,
            modifiedZScore,
            deviationPercent,
            risk,
            potentialOutlier,
            newMean,
            newStdDev,
            stdDevIncrease,
            beforeNormality,
            afterNormality,
            normalityChangedToRisk,
            impactRisk
        });

        addNewSampleButton.disabled = false;

    }

    function showNewSampleAnalysis(result) {

        newSampleEmpty.classList.add("hidden");
        newSampleResults.classList.remove("hidden");

        const riskElement = document.getElementById("newSampleRisk");
        const outlierElement = document.getElementById("newSampleOutlier");

        const alert = document.getElementById("newSampleAlert");
        const alertTitle =
            document.getElementById("newSampleAlertTitle");

        const alertText =
            document.getElementById("newSampleAlertText");

        riskElement.textContent = result.risk;

        outlierElement.textContent =
            `Potential Outlier: ${result.potentialOutlier ? "YES" : "NO"}`;

        outlierElement.className =
            `sample-outlier-badge ${result.potentialOutlier ? "yes" : "no"}`;

        alert.className =
            `new-sample-alert ${result.risk.toLowerCase()}`;

        if (result.risk === "CRITICAL" || result.risk === "HIGH") {

            alertTitle.textContent =
                "⚠ Extremely atypical result.";

            alertText.textContent =
                "This sample is outside the expected process variation "
                + "and may significantly impact distribution analysis.";

        } else if (result.risk === "MODERATE") {

            alertTitle.textContent =
                "⚠ Sample requires additional review.";

            alertText.textContent =
                "This result is outside the central historical grouping, "
                + "but it does not meet the strongest outlier criteria.";

        } else {

            alertTitle.textContent =
                "✓ Sample is consistent with the historical dataset.";

            alertText.textContent =
                "This result remains within the expected historical variation.";

        }

        document.getElementById("newHistoricalMean").textContent =
            formatValue(result.historicalMean);

        document.getElementById("newHistoricalStdDev").textContent =
            formatStandardDeviation(result.historicalStdDev);

        document.getElementById("newSampleDisplay").textContent =
            formatValue(result.sample);

        document.getElementById("newDistanceMean").textContent =
            `${result.deviationPercent >= 0 ? "+" : ""}`
            + `${result.deviationPercent.toFixed(2)}%`;

        document.getElementById("newZScore").textContent =
            formatScore(result.zScore);

        document.getElementById("newModifiedZScore").textContent =
            formatScore(result.modifiedZScore);

        document.getElementById("beforeMean").textContent =
            formatValue(result.historicalMean);

        document.getElementById("afterMean").textContent =
            formatValue(result.newMean);

        document.getElementById("beforeStatus").textContent =
            result.beforeNormality.status === "RISK"
                ? "Distribution risk detected"
                : "Baseline distribution";

        document.getElementById("afterStatus").textContent =
            result.afterNormality.status === "RISK"
                ? "Distribution risk detected"
                : "No new screening risk";

        const impactMessage =
            document.getElementById("distributionImpactMessage");

        if (result.impactRisk) {

            impactMessage.classList.remove("hidden");

            if (result.normalityChangedToRisk) {

                impactMessage.querySelector("strong").textContent =
                    "⚠ Adding this sample may cause loss of normality "
                    + "and affect downstream statistical analysis.";

            } else {

                impactMessage.querySelector("strong").textContent =
                    "⚠ Adding this sample may increase distribution risk.";

            }

        } else {

            impactMessage.classList.add("hidden");

        }

        const recommendation =
            document.getElementById("newSampleRecommendation");

        if (result.risk === "CRITICAL" || result.risk === "HIGH") {

            recommendation.textContent =
                "Review setup, measurement system, sample condition, "
                + "test execution, equipment status, and raw data before "
                + "inclusion in final analysis. Do not remove the result "
                + "without documented technical justification.";

        } else if (result.risk === "MODERATE") {

            recommendation.textContent =
                "Confirm the test conditions and compare the result with "
                + "the applicable acceptance criteria. Continue monitoring "
                + "for similar observations.";

        } else {

            recommendation.textContent =
                "The sample is statistically consistent with the historical "
                + "dataset. Continue according to the applicable test procedure "
                + "and acceptance criteria.";

        }

    }

    function formatScore(score) {

        if (score === Infinity) return "+∞";
        if (score === -Infinity) return "-∞";
        if (!Number.isFinite(score)) return "—";

        return score.toFixed(2);

    }

    /* =====================================================
       ADD NEW SAMPLE
    ===================================================== */

    addNewSampleButton.addEventListener("click", function () {

        if (lastEvaluatedSample === null) return;

        let formattedNewValue;

        if (currentMode === "bolus") {

            const originalValue = newSampleValue.value.trim();

            formattedNewValue = originalValue.replace(",", ".");

        } else {

            formattedNewValue = secondsToTime(lastEvaluatedSample);

        }

        const currentText = historicalData.value.trim();

        historicalData.value =
            currentText
                ? `${currentText}\n${formattedNewValue}`
                : formattedNewValue;

        saveCurrentDataset();

        updateValidSampleCount();

        newSampleValue.value = "";
        newSampleError.textContent = "";
        lastEvaluatedSample = null;

        addNewSampleButton.disabled = true;

        newSampleResults.classList.add("hidden");
        newSampleEmpty.classList.remove("hidden");

        analyzeDataset();

    });

    /* =====================================================
       STORAGE
    ===================================================== */

    function saveCurrentDataset() {

        const dataKey =
            currentMode === "bolus"
                ? storageKeys.bolus
                : storageKeys.occlusion;

        const nameKey =
            currentMode === "bolus"
                ? storageKeys.bolusName
                : storageKeys.occlusionName;

        localStorage.setItem(dataKey, historicalData.value);
        localStorage.setItem(nameKey, datasetName.value);

    }

    function loadSavedDataset() {

        const dataKey =
            currentMode === "bolus"
                ? storageKeys.bolus
                : storageKeys.occlusion;

        const nameKey =
            currentMode === "bolus"
                ? storageKeys.bolusName
                : storageKeys.occlusionName;

        historicalData.value =
            localStorage.getItem(dataKey) || "";

        datasetName.value =
            localStorage.getItem(nameKey) || "";

    }

    historicalData.addEventListener("input", function () {
        updateValidSampleCount();
        saveCurrentDataset();
    });

    datasetName.addEventListener("input", saveCurrentDataset);

    decimalPrecision.addEventListener("change", function () {
        localStorage.setItem(
            "sampleAnalyzerPrecision",
            decimalPrecision.value
        );

        if (currentDataset.length >= 8) {
            analyzeDataset();
        }
    });

    function updateValidSampleCount() {

        const parsedDataset = parseDataset(false);

        validSampleCount.textContent =
            parsedDataset.values.length;

    }

    /* =====================================================
       EXAMPLES AND RESET
    ===================================================== */

    loadExampleButton.addEventListener("click", function () {

        if (currentMode === "bolus") {

            historicalData.value = [
                "5.001245",
                "4.998410",
                "5.003125",
                "5.000840",
                "4.997950",
                "5.002731",
                "5.004206",
                "4.999382",
                "5.001906",
                "5.000115",
                "4.996842",
                "5.003614",
                "5.001078",
                "4.999740",
                "5.002480",
                "4.998925",
                "5.000632",
                "5.003057",
                "4.997614",
                "5.001521",
                "5.004011",
                "4.999167",
                "5.002098",
                "5.000391",
                "4.998216",
                "5.003842",
                "5.001334",
                "4.997305",
                "5.000954",
                "5.035000"
            ].join("\n");

            datasetName.value = "Bolus Example Dataset";

        } else {

            historicalData.value = [
                "00:12:04",
                "00:12:08",
                "00:12:11",
                "00:12:06",
                "00:12:09",
                "00:12:03",
                "00:12:07",
                "00:12:10",
                "00:12:05",
                "00:12:12",
                "00:12:08",
                "00:12:06",
                "00:12:09",
                "00:12:04",
                "00:12:07",
                "00:12:11",
                "00:12:05",
                "00:12:08",
                "00:12:10",
                "00:12:06",
                "00:12:03",
                "00:12:09",
                "00:12:07",
                "00:12:05",
                "00:12:11",
                "00:12:08",
                "00:12:04",
                "00:12:10",
                "00:12:06",
                "00:13:00"
            ].join("\n");

            datasetName.value = "Occlusion Example Dataset";

        }

        updateValidSampleCount();
        saveCurrentDataset();
        analyzeDataset();

    });

    clearDatasetButton.addEventListener("click", function () {

        historicalData.value = "";
        datasetName.value = "";
        currentDataset = [];
        lastEvaluatedSample = null;

        saveCurrentDataset();
        updateValidSampleCount();
        resetDisplayedAnalysis();

        datasetError.textContent = "";
        newSampleError.textContent = "";
        newSampleValue.value = "";

    });

    function resetDisplayedAnalysis() {

        emptyAnalysis.classList.remove("hidden");
        analysisResults.classList.add("hidden");

        newSampleEmpty.classList.remove("hidden");
        newSampleResults.classList.add("hidden");

        addNewSampleButton.disabled = true;

        overallStatus.className =
            "overall-status neutral";

        overallStatus.textContent =
            "Waiting for data";

    }

    /* =====================================================
       BUTTON EVENTS
    ===================================================== */

    analyzeDatasetButton.addEventListener(
        "click",
        analyzeDataset
    );

    evaluateNewSampleButton.addEventListener(
        "click",
        evaluateNewSample
    );

    newSampleValue.addEventListener("keydown", function (event) {

        if (event.key === "Enter") {
            evaluateNewSample();
        }

    });

    /* =====================================================
       INITIALIZE
    ===================================================== */

    const savedPrecision =
        localStorage.getItem("sampleAnalyzerPrecision");

    if (savedPrecision) {
        decimalPrecision.value = savedPrecision;
    }

    configureMode();
    loadSavedDataset();
    updateValidSampleCount();

});




/* ========================================================================== */
/* LAB SEATING MAP                                                            */
/* ========================================================================== */

document.addEventListener("DOMContentLoaded", function () {

    const initialLabSelect = document.getElementById("initialLabSelect");
    const labWelcomeCard = document.getElementById("labWelcomeCard");
    const labDirectoryApp = document.getElementById("labDirectoryApp");

    const labSelect = document.getElementById("labSelect");
    const employeeSelect = document.getElementById("employeeSelect");
    const personSearch = document.getElementById("personSearch");
    const searchResults = document.getElementById("searchResults");

    const locatePersonBtn = document.getElementById("locatePersonBtn");
    const editLayoutBtn = document.getElementById("editLayoutBtn");

    const lab1Plan = document.getElementById("lab1Plan");
    const lab2Plan = document.getElementById("lab2Plan");

    const activeLabTitle = document.getElementById("activeLabTitle");
    const activeLabSubtitle = document.getElementById("activeLabSubtitle");
    const selectedLocationText = document.getElementById(
        "selectedLocationText"
    );

    const lab1SeatCount = document.getElementById("lab1SeatCount");
    const lab2SeatCount = document.getElementById("lab2SeatCount");

    const assignmentModal = document.getElementById("assignmentModal");
    const assignmentModalOverlay = document.getElementById(
        "assignmentModalOverlay"
    );

    const assignmentModalTitle = document.getElementById(
        "assignmentModalTitle"
    );

    const modalSeatReference = document.getElementById(
        "modalSeatReference"
    );

    const assignmentForm = document.getElementById("assignmentForm");
    const assignmentPerson = document.getElementById("assignmentPerson");
    const assignmentStatus = document.getElementById("assignmentStatus");

    const closeAssignmentModal = document.getElementById(
        "closeAssignmentModal"
    );

    const clearAssignmentBtn = document.getElementById(
        "clearAssignmentBtn"
    );

    const allSeats = Array.from(document.querySelectorAll(".seat"));

    let activeLab = "";
    let selectedSeat = null;
    let editMode = false;

    const personnelList = [
        "Aaron",
        "Alberto",
        "Alejandro",
        "Anthony",
        "Cristel",
        "Dorothy",
        "Dylana",
        "Felix",
        "Fernanda",
        "Geiner",
        "Isaac",
        "Iveth",
        "Jennifer",
        "Jose",
        "Joshua",
        "Junior",
        "Kendy",
        "Kevin",
        "Manfred",
        "Mauricio",
        "Ignacio",
        "Omar",
        "Randy",
        "Rolando",
        "Susana",
        "Valeria"
    ];

    const statusLabels = {
        tester: "Tester",
        technician: "Technician",
        learning: "Learning",
        supervisor: "Supervisor",
        unassigned: "Unassigned"
    };

    const statusClasses = [
        "status-tester",
        "status-technician",
        "status-learning",
        "status-away",
        "status-unassigned"
    ];

    function initializeLabMap() {

        restoreSavedAssignments();
        populateAssignmentPersonList();
        renderAllSeats();
        updateSeatCounters();
        attachSeatEvents();

    }

    function getCurrentLabSeats() {

        return allSeats.filter(function (seat) {
            return seat.dataset.lab === activeLab;
        });

    }

    function getAssignedSeats() {

        return allSeats.filter(function (seat) {

            const person = seat.dataset.person.trim();

            return person !== "" && person !== "I-learning";

        });

    }

    function populateAssignmentPersonList() {

        assignmentPerson.innerHTML =
            '<option value="">Unassigned</option>' +
            '<option value="I-learning">I-learning</option>';

        personnelList.forEach(function (person) {

            const option = document.createElement("option");

            option.value = person;
            option.textContent = person;

            assignmentPerson.appendChild(option);

        });

    }

    function renderAllSeats() {

        allSeats.forEach(function (seat) {

            const person = seat.dataset.person || "";
            const seatReference = seat.dataset.seat;
            const status = seat.dataset.status || "unassigned";

            seat.innerHTML = "";

            const statusIndicator = document.createElement("span");

            statusIndicator.className =
                "seat-status status-" + status;

            const personLabel = document.createElement("span");

            personLabel.className = "seat-person";

            personLabel.textContent =
                person.trim() === ""
                    ? "Available"
                    : person;

            const referenceLabel = document.createElement("span");

            referenceLabel.className = "seat-reference";
            referenceLabel.textContent = seatReference;

            const tooltip = document.createElement("div");

            tooltip.className = "seat-tooltip";

            const tooltipName = document.createElement("strong");

            tooltipName.textContent =
                person.trim() === ""
                    ? "Unassigned seat"
                    : person;

            const tooltipDetails = document.createElement("span");

            tooltipDetails.textContent =
                getLabDisplayName(seat.dataset.lab) +
                " · " +
                seatReference +
                " · " +
                statusLabels[status];

            tooltip.appendChild(tooltipName);
            tooltip.appendChild(tooltipDetails);

            seat.appendChild(statusIndicator);
            seat.appendChild(personLabel);
            seat.appendChild(referenceLabel);
            seat.appendChild(tooltip);

            seat.setAttribute(
                "aria-label",
                tooltipName.textContent + ", " + tooltipDetails.textContent
            );

            seat.setAttribute("tabindex", "0");

        });

        populateEmployeeSelect();

    }

    function updateSeatCounters() {

        const lab1Seats = allSeats.filter(function (seat) {
            return seat.dataset.lab === "lab1";
        });

        const lab2Seats = allSeats.filter(function (seat) {
            return seat.dataset.lab === "lab2";
        });

        const lab1Assigned = lab1Seats.filter(function (seat) {
            return seat.dataset.person.trim() !== "";
        }).length;

        const lab2Assigned = lab2Seats.filter(function (seat) {
            return seat.dataset.person.trim() !== "";
        }).length;

        lab1SeatCount.textContent =
            lab1Assigned + " of " + lab1Seats.length + " assigned";

        lab2SeatCount.textContent =
            lab2Assigned + " of " + lab2Seats.length + " assigned";

    }

    function populateEmployeeSelect() {

        const previousSelection = employeeSelect.value;

        employeeSelect.innerHTML =
            '<option value="">Select a person</option>';

        const seats = getAssignedSeats()
            .slice()
            .sort(function (seatA, seatB) {

                return seatA.dataset.person.localeCompare(
                    seatB.dataset.person
                );

            });

        seats.forEach(function (seat) {

            const option = document.createElement("option");

            option.value = seat.dataset.seat;

            option.textContent =
                seat.dataset.person +
                " — " +
                getLabDisplayName(seat.dataset.lab);

            employeeSelect.appendChild(option);

        });

        const previousOptionExists = Array.from(
            employeeSelect.options
        ).some(function (option) {
            return option.value === previousSelection;
        });

        if (previousOptionExists) {
            employeeSelect.value = previousSelection;
        }

    }

    function showLab(labValue) {

        if (!labValue) {
            return;
        }

        activeLab = labValue;

        labWelcomeCard.hidden = true;
        labDirectoryApp.hidden = false;

        labSelect.value = labValue;

        lab1Plan.hidden = labValue !== "lab1";
        lab2Plan.hidden = labValue !== "lab2";

        activeLabTitle.textContent = getLabDisplayName(labValue);

        activeLabSubtitle.textContent =
            "Select a person to highlight the assigned location in " +
            getLabDisplayName(labValue) +
            ".";

        selectedLocationText.textContent =
            "Select a person from the list";

        clearSeatHighlights();

        personSearch.value = "";
        searchResults.hidden = true;

        labDirectoryApp.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    }

    function getLabDisplayName(labValue) {

        if (labValue === "lab1") {
            return "Lab 1";
        }

        if (labValue === "lab2") {
            return "Lab 2";
        }

        return "Laboratory";

    }

    function locateSeatByReference(seatReference) {

        if (!seatReference) {

            selectedLocationText.textContent =
                "Select a person from the list";

            return;

        }

        const seat = allSeats.find(function (currentSeat) {
            return currentSeat.dataset.seat === seatReference;
        });

        if (!seat) {
            return;
        }

        const targetLab = seat.dataset.lab;

        if (activeLab !== targetLab) {

            showLab(targetLab);
            labSelect.value = targetLab;

        }

        clearSeatHighlights();

        seat.classList.add("is-selected");

        selectedLocationText.textContent =
            seat.dataset.person +
            " · " +
            getLabDisplayName(targetLab) +
            " · Seat " +
            seat.dataset.seat;

        employeeSelect.value = seat.dataset.seat;

        window.setTimeout(function () {

            seat.scrollIntoView({
                behavior: "smooth",
                block: "center",
                inline: "center"
            });

        }, 150);

    }

    function clearSeatHighlights() {

        allSeats.forEach(function (seat) {
            seat.classList.remove("is-selected");
        });

    }

    function filterPersonnel(searchValue) {

        const normalizedSearch = searchValue
            .trim()
            .toLowerCase();

        searchResults.innerHTML = "";

        if (normalizedSearch === "") {

            searchResults.hidden = true;
            return;

        }

        const matches = getAssignedSeats().filter(function (seat) {

            return seat.dataset.person
                .toLowerCase()
                .includes(normalizedSearch);

        });

        if (matches.length === 0) {

            const emptyMessage = document.createElement("div");

            emptyMessage.className = "search-result-item";
            emptyMessage.textContent = "No personnel found.";

            searchResults.appendChild(emptyMessage);
            searchResults.hidden = false;

            return;

        }

        matches.forEach(function (seat) {

            const resultButton = document.createElement("button");

            resultButton.type = "button";
            resultButton.className = "search-result-item";

            const resultName = document.createElement("strong");
            resultName.textContent = seat.dataset.person;

            const resultLocation = document.createElement("span");

            resultLocation.textContent =
                getLabDisplayName(seat.dataset.lab) +
                " · Seat " +
                seat.dataset.seat;

            resultButton.appendChild(resultName);
            resultButton.appendChild(resultLocation);

            resultButton.addEventListener("click", function () {

                personSearch.value = seat.dataset.person;
                searchResults.hidden = true;

                locateSeatByReference(seat.dataset.seat);

            });

            searchResults.appendChild(resultButton);

        });

        searchResults.hidden = false;

    }

    function toggleEditMode() {

        editMode = !editMode;

        editLayoutBtn.classList.toggle("active", editMode);
        editLayoutBtn.setAttribute(
            "aria-pressed",
            String(editMode)
        );

        allSeats.forEach(function (seat) {
            seat.classList.toggle("editable", editMode);
        });

        if (editMode) {

            editLayoutBtn.lastChild.textContent = " Finish Editing";

            selectedLocationText.textContent =
                "Editing enabled · Select any seat";

        } else {

            editLayoutBtn.lastChild.textContent =
                " Edit Assignments";

            selectedLocationText.textContent =
                "Select a person from the list";

        }

    }

    function attachSeatEvents() {

        allSeats.forEach(function (seat) {

            seat.addEventListener("click", function () {

                if (editMode) {

                    openAssignmentEditor(seat);
                    return;

                }

                const person = seat.dataset.person.trim();

                if (person !== "") {
                    locateSeatByReference(seat.dataset.seat);
                }

            });

            seat.addEventListener("keydown", function (event) {

                if (event.key !== "Enter" && event.key !== " ") {
                    return;
                }

                event.preventDefault();

                if (editMode) {
                    openAssignmentEditor(seat);
                } else {
                    locateSeatByReference(seat.dataset.seat);
                }

            });

        });

    }

    function openAssignmentEditor(seat) {

        selectedSeat = seat;

        const person = seat.dataset.person || "";
        const status = seat.dataset.status || "unassigned";

        assignmentModalTitle.textContent =
            person.trim() === ""
                ? "Assign personnel"
                : "Edit " + person;

        modalSeatReference.textContent =
            getLabDisplayName(seat.dataset.lab) +
            " · Seat " +
            seat.dataset.seat;

        addMissingPersonOption(person);

        assignmentPerson.value = person;
        assignmentStatus.value = status;

        assignmentModal.hidden = false;
        document.body.style.overflow = "hidden";

        assignmentPerson.focus();

    }

    function addMissingPersonOption(person) {

        if (!person) {
            return;
        }

        const optionExists = Array.from(
            assignmentPerson.options
        ).some(function (option) {
            return option.value === person;
        });

        if (!optionExists) {

            const option = document.createElement("option");

            option.value = person;
            option.textContent = person;

            assignmentPerson.appendChild(option);

        }

    }

    function closeEditor() {

        assignmentModal.hidden = true;
        document.body.style.overflow = "";

        selectedSeat = null;

    }

    function saveAssignment(event) {

        event.preventDefault();

        if (!selectedSeat) {
            return;
        }

        const person = assignmentPerson.value;
        let status = assignmentStatus.value;

        if (person === "") {
            status = "unassigned";
        }

        removeDuplicateAssignment(
            person,
            selectedSeat.dataset.seat
        );

        selectedSeat.dataset.person = person;
        selectedSeat.dataset.status = status;

        saveAssignments();
        renderAllSeats();
        updateSeatCounters();

        selectedLocationText.textContent =
            person === ""
                ? getLabDisplayName(selectedSeat.dataset.lab) +
                  " · Seat " +
                  selectedSeat.dataset.seat +
                  " is available"
                : person +
                  " · " +
                  getLabDisplayName(selectedSeat.dataset.lab) +
                  " · Seat " +
                  selectedSeat.dataset.seat;

        closeEditor();

    }

    function removeDuplicateAssignment(person, selectedSeatReference) {

        if (
            person === "" ||
            person === "I-learning"
        ) {
            return;
        }

        allSeats.forEach(function (seat) {

            const samePerson =
                seat.dataset.person === person;

            const differentSeat =
                seat.dataset.seat !== selectedSeatReference;

            if (samePerson && differentSeat) {

                seat.dataset.person = "";
                seat.dataset.status = "unassigned";

            }

        });

    }

    function clearCurrentAssignment() {

        if (!selectedSeat) {
            return;
        }

        selectedSeat.dataset.person = "";
        selectedSeat.dataset.status = "unassigned";

        saveAssignments();
        renderAllSeats();
        updateSeatCounters();

        selectedLocationText.textContent =
            getLabDisplayName(selectedSeat.dataset.lab) +
            " · Seat " +
            selectedSeat.dataset.seat +
            " is available";

        closeEditor();

    }

    function saveAssignments() {

        const assignments = allSeats.map(function (seat) {

            return {
                seat: seat.dataset.seat,
                lab: seat.dataset.lab,
                person: seat.dataset.person,
                status: seat.dataset.status
            };

        });

        localStorage.setItem(
            "t12LabSeatAssignments",
            JSON.stringify(assignments)
        );

    }

    function restoreSavedAssignments() {

        const savedAssignments = localStorage.getItem(
            "t12LabSeatAssignments"
        );

        if (!savedAssignments) {
            return;
        }

        try {

            const assignments = JSON.parse(savedAssignments);

            assignments.forEach(function (assignment) {

                const matchingSeat = allSeats.find(function (seat) {
                    return seat.dataset.seat === assignment.seat;
                });

                if (!matchingSeat) {
                    return;
                }

                matchingSeat.dataset.person =
                    assignment.person || "";

                matchingSeat.dataset.status =
                    assignment.status || "unassigned";

            });

        } catch (error) {

            console.error(
                "The saved lab assignments could not be restored.",
                error
            );

        }

    }

    initialLabSelect.addEventListener("change", function () {

        showLab(initialLabSelect.value);

    });

    labSelect.addEventListener("change", function () {

        showLab(labSelect.value);

    });

    employeeSelect.addEventListener("change", function () {

        if (employeeSelect.value) {
            locateSeatByReference(employeeSelect.value);
        }

    });

    locatePersonBtn.addEventListener("click", function () {

        locateSeatByReference(employeeSelect.value);

    });

    personSearch.addEventListener("input", function () {

        filterPersonnel(personSearch.value);

    });

    personSearch.addEventListener("keydown", function (event) {

        if (event.key !== "Enter") {
            return;
        }

        const firstResult = searchResults.querySelector(
            ".search-result-item"
        );

        if (firstResult) {
            firstResult.click();
        }

    });

    document.addEventListener("click", function (event) {

        const clickedInsideSearch =
            event.target.closest(".person-search-wrapper");

        if (!clickedInsideSearch) {
            searchResults.hidden = true;
        }

    });

    editLayoutBtn.addEventListener("click", toggleEditMode);

    assignmentForm.addEventListener("submit", saveAssignment);

    closeAssignmentModal.addEventListener(
        "click",
        closeEditor
    );

    assignmentModalOverlay.addEventListener(
        "click",
        closeEditor
    );

    clearAssignmentBtn.addEventListener(
        "click",
        clearCurrentAssignment
    );

    assignmentPerson.addEventListener("change", function () {

        if (assignmentPerson.value === "") {

            assignmentStatus.value = "unassigned";

        } else if (
            assignmentPerson.value === "I-learning"
        ) {

            assignmentStatus.value = "learning";

        } else if (
            assignmentStatus.value === "unassigned"
        ) {

            assignmentStatus.value = "tester";

        }

    });

    document.addEventListener("keydown", function (event) {

        if (
            event.key === "Escape" &&
            !assignmentModal.hidden
        ) {
            closeEditor();
        }

    });

    initializeLabMap();

});

/* ========================================================================== */
/* T12 PERSONNEL DIRECTORY                                                    */
/* ========================================================================== */

document.addEventListener("DOMContentLoaded", function () {

    /*
     * EMPLOYEE NAME = iLearning number
     * Legacy Person Number = badge number
     *
     * The values below come from the personnel information supplied
     * for the T12 directory.
     */

    const personnelDirectoryData = [

        // OPERATORS

        {
            employeeName: "111168",
            fullName: "Rodvin Castillo Gonzalez",
            jobTitle: "ISV Laboratory Operator",
            legacyPersonNumber: "30004799",
            lab: "2",
            category: "operator"
        },
        {
            employeeName: "120187",
            fullName: "Kevin Sanchez Gonzalez",
            jobTitle: "ISV Laboratory Operator",
            legacyPersonNumber: "30006097",
            lab: "2",
            category: "operator"
        },
        {
            employeeName: "118002",
            fullName: "Johan Cruz",
            jobTitle: "ISV Laboratory Operator",
            legacyPersonNumber: "30005516",
            lab: "2",
            category: "operator"
        },
        {
            employeeName: "117390",
            fullName: "Junior Hernandez",
            jobTitle: "ISV Laboratory Operator",
            legacyPersonNumber: "30005363",
            lab: "1",
            category: "operator"
        },
        {
            employeeName: "118011",
            fullName: "Jose Romero",
            jobTitle: "ISV Laboratory Operator",
            legacyPersonNumber: "30005521",
            lab: "1",
            category: "operator"
        },
        {
            employeeName: "92987",
            fullName: "Isaac Vargas",
            jobTitle: "ISV Laboratory Operator",
            legacyPersonNumber: "30004203",
            lab: "2",
            category: "operator"
        },
        {
            employeeName: "89912",
            fullName: "Jennifer Flores",
            jobTitle: "ISV Laboratory Operator",
            legacyPersonNumber: "30003747",
            lab: "1",
            category: "operator"
        },
        {
            employeeName: "90476",
            fullName: "Manfred Mata",
            jobTitle: "ISV Laboratory Operator",
            legacyPersonNumber: "30003889",
            lab: "2",
            category: "operator"
        },
        {
            employeeName: "110153",
            fullName: "Felix Torres",
            jobTitle: "ISV Laboratory Operator",
            legacyPersonNumber: "30004735",
            lab: "2",
            category: "operator"
        },
        {
            employeeName: "118291",
            fullName: "Dylana Arce",
            jobTitle: "ISV Laboratory Operator",
            legacyPersonNumber: "30005621",
            lab: "1",
            category: "operator"
        },
        {
            employeeName: "118969",
            fullName: "Cristel Stanley",
            jobTitle: "ISV Laboratory Operator",
            legacyPersonNumber: "30005757",
            lab: "2",
            category: "operator"
        },
        {
            employeeName: "110479",
            fullName: "Susana Restrepo",
            jobTitle: "ISV Laboratory Operator",
            legacyPersonNumber: "30004780",
            lab: "1",
            category: "operator"
        },
        {
            employeeName: "120189",
            fullName: "Jose Duarte",
            jobTitle: "ISV Laboratory Operator",
            legacyPersonNumber: "30006098",
            lab: "2",
            category: "operator"
        },
        {
            employeeName: "111611",
            fullName: "Valeria Madrigal",
            jobTitle: "ISV Laboratory Operator",
            legacyPersonNumber: "30004865",
            lab: "2",
            category: "operator"
        },
        {
            employeeName: "115100",
            fullName: "Dorothy Mojica",
            jobTitle: "ISV Laboratory Operator",
            legacyPersonNumber: "30005104",
            lab: "1",
            category: "operator"
        },
        {
            employeeName: "120930",
            fullName: "Geiner Cordero",
            jobTitle: "ISV Laboratory Operator",
            legacyPersonNumber: "30006194",
            lab: "1",
            category: "operator"
        },
        {
            employeeName: "120934",
            fullName: "Ignacio Torrentes Rojas",
            jobTitle: "ISV Laboratory Operator",
            legacyPersonNumber: "30006196",
            lab: "1",
            category: "operator"
        },
        {
            employeeName: "118901",
            fullName: "Anthony Arguedas",
            jobTitle: "ISV Laboratory Operator",
            legacyPersonNumber: "30005745",
            lab: "2",
            category: "operator"
        },
        {
            employeeName: "121377",
            fullName: "Rolando Brenes",
            jobTitle: "ISV Laboratory Operator",
            legacyPersonNumber: "30006293",
            lab: "1",
            category: "operator"
        },

        // TECHNICIANS

        {
            employeeName: "89284",
            fullName: "Randy Martinez",
            jobTitle: "R&D System Verification Technician",
            legacyPersonNumber: "30003674",
            lab: "1",
            category: "technician"
        },
        {
            employeeName: "20337",
            fullName: "Jose Sanchez",
            jobTitle: "R&D System Verification Technician",
            legacyPersonNumber: "20455855",
            lab: "1",
            category: "technician"
        },
        {
            employeeName: "110828",
            fullName: "María Calderón",
            jobTitle: "R&D System Verification Technician",
            legacyPersonNumber: "30004903",
            lab: "1",
            category: "technician"
        },
        {
            employeeName: "97989",
            fullName: "Joshua Núñez",
            jobTitle: "R&D System Verification Technician",
            legacyPersonNumber: "30004668",
            lab: "2",
            category: "technician"
        },
        {
            employeeName: "110823",
            fullName: "Kendy Miranda",
            jobTitle: "R&D System Verification Technician",
            legacyPersonNumber: "30004902",
            lab: "2",
            category: "technician"
        },
        {
            employeeName: "47441",
            fullName: "Aaron Carballo",
            jobTitle: "R&D System Verification Technician",
            legacyPersonNumber: "30001020",
            lab: "2",
            category: "technician"
        },

        // SUPERVISOR

        {
            employeeName: "32958",
            fullName: "Iveth Arredondo Vega",
            jobTitle: "Supervisor",
            legacyPersonNumber: "30000311",
            lab: "2",
            category: "supervisor"
        }

    ];

    const openDirectoryButton = document.getElementById(
        "openPersonnelDirectoryBtn"
    );

    const closeDirectoryButton = document.getElementById(
        "closePersonnelDirectoryBtn"
    );

    const personnelWelcomeCard = document.getElementById(
        "personnelWelcomeCard"
    );

    const personnelDirectoryApp = document.getElementById(
        "personnelDirectoryApp"
    );

    const roleFilter = document.getElementById(
        "personnelRoleFilter"
    );

    const labFilter = document.getElementById(
        "personnelLabFilter"
    );

    const nameSearch = document.getElementById(
        "personnelNameSearch"
    );

    const clearSearchButton = document.getElementById(
        "clearPersonnelSearchBtn"
    );

    const employeeSelect = document.getElementById(
        "personnelEmployeeSelect"
    );

    const nameResults = document.getElementById(
        "personnelNameResults"
    );

    const resultSummary = document.getElementById(
        "personnelResultSummary"
    );

    const emptyState = document.getElementById(
        "personnelEmptyState"
    );

    const noResultsState = document.getElementById(
        "personnelNoResults"
    );

    const resetFiltersButton = document.getElementById(
        "resetPersonnelFiltersBtn"
    );

    const profileCard = document.getElementById(
        "personnelProfileCard"
    );

    const closeProfileButton = document.getElementById(
        "closePersonnelProfileBtn"
    );

    const toggleSensitiveButton = document.getElementById(
        "toggleSensitiveDataBtn"
    );

    const profileAvatar = document.getElementById(
        "personnelAvatar"
    );

    const profileRoleBadge = document.getElementById(
        "personnelRoleBadge"
    );

    const profileName = document.getElementById(
        "personnelProfileName"
    );

    const profileSubtitle = document.getElementById(
        "personnelProfileJobTitle"
    );

    const profileEmployeeNumber = document.getElementById(
        "personnelEmployeeNumber"
    );

    const profileFullName = document.getElementById(
        "personnelFullName"
    );

    const profileJobTitle = document.getElementById(
        "personnelJobTitle"
    );

    const profileLegacyNumber = document.getElementById(
        "personnelLegacyNumber"
    );

    const profileLab = document.getElementById(
        "personnelLab"
    );

    let currentlyFilteredPersonnel = [];
    let selectedPersonnelIndex = null;

    const categoryLabels = {
        operator: "Operator",
        technician: "Technician",
        supervisor: "Supervisor"
    };

    function normalizeSearchValue(value) {

        return value
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim();

    }

    function getInitials(fullName) {

        const nameParts = fullName
            .trim()
            .split(/\s+/)
            .filter(Boolean);

        if (nameParts.length === 0) {
            return "--";
        }

        if (nameParts.length === 1) {
            return nameParts[0].slice(0, 2).toUpperCase();
        }

        return (
            nameParts[0][0] +
            nameParts[nameParts.length - 1][0]
        ).toUpperCase();

    }

    function getFilteredPersonnel() {

        const selectedRole = roleFilter.value;
        const selectedLab = labFilter.value;
        const normalizedSearch = normalizeSearchValue(
            nameSearch.value
        );

        return personnelDirectoryData
            .map(function (person, originalIndex) {

                return {
                    person: person,
                    originalIndex: originalIndex
                };

            })
            .filter(function (entry) {

                const person = entry.person;

                const roleMatches =
                    selectedRole === "all" ||
                    person.category === selectedRole;

                const labMatches =
                    selectedLab === "all" ||
                    person.lab === selectedLab;

                const searchableText = normalizeSearchValue(
                    person.fullName +
                    " " +
                    person.jobTitle
                );

                const nameMatches =
                    normalizedSearch === "" ||
                    searchableText.includes(normalizedSearch);

                return roleMatches && labMatches && nameMatches;

            })
            .sort(function (entryA, entryB) {

                return entryA.person.fullName.localeCompare(
                    entryB.person.fullName
                );

            });

    }

    function updateDirectoryResults() {

        currentlyFilteredPersonnel = getFilteredPersonnel();

        const resultCount = currentlyFilteredPersonnel.length;

        resultSummary.textContent =
            resultCount === 1
                ? "1 person matches the current selection."
                : resultCount +
                  " people match the current selection.";

        clearSearchButton.hidden =
            nameSearch.value.trim() === "";

        populateEmployeeDropdown();
        renderNameResultButtons();

        if (resultCount === 0) {

            emptyState.hidden = true;
            profileCard.hidden = true;
            noResultsState.hidden = false;
            employeeSelect.disabled = true;

            return;

        }

        employeeSelect.disabled = false;
        noResultsState.hidden = true;

        if (profileCard.hidden) {
            emptyState.hidden = false;
        }

    }

    function populateEmployeeDropdown() {

        employeeSelect.innerHTML =
            '<option value="">Select a person</option>';

        currentlyFilteredPersonnel.forEach(function (entry) {

            const option = document.createElement("option");

            option.value = String(entry.originalIndex);

            option.textContent =
                entry.person.fullName +
                " — " +
                categoryLabels[entry.person.category];

            employeeSelect.appendChild(option);

        });

        if (
            selectedPersonnelIndex !== null &&
            currentlyFilteredPersonnel.some(function (entry) {
                return entry.originalIndex === selectedPersonnelIndex;
            })
        ) {

            employeeSelect.value = String(
                selectedPersonnelIndex
            );

        } else {

            employeeSelect.value = "";

        }

    }

    function renderNameResultButtons() {

        nameResults.innerHTML = "";

        /*
         * Name shortcut buttons are displayed only when the user
         * types in the search bar. Otherwise, the dropdown remains
         * the main selection method.
         */

        if (
            nameSearch.value.trim() === "" ||
            currentlyFilteredPersonnel.length === 0
        ) {

            nameResults.hidden = true;
            return;

        }

        currentlyFilteredPersonnel.forEach(function (entry) {

            const resultButton = document.createElement("button");

            resultButton.type = "button";
            resultButton.className = "personnel-result-button";

            const resultDot = document.createElement("span");

            const resultName = document.createTextNode(
                entry.person.fullName
            );

            resultButton.appendChild(resultDot);
            resultButton.appendChild(resultName);

            resultButton.addEventListener("click", function () {

                displayPersonnelProfile(entry.originalIndex);

            });

            nameResults.appendChild(resultButton);

        });

        nameResults.hidden = false;

    }

    function displayPersonnelProfile(personIndex) {

        const person = personnelDirectoryData[personIndex];

        if (!person) {
            return;
        }

        selectedPersonnelIndex = personIndex;

        profileAvatar.textContent = getInitials(person.fullName);

        profileRoleBadge.textContent =
            categoryLabels[person.category];

        profileRoleBadge.className =
            "personnel-role-badge role-" +
            person.category;

        profileName.textContent = person.fullName;
        profileSubtitle.textContent = person.jobTitle;

        profileEmployeeNumber.textContent =
            person.employeeName || "Not provided";

        profileFullName.textContent =
            person.fullName || "Not provided";

        profileJobTitle.textContent =
            person.jobTitle || "Not provided";

        profileLegacyNumber.textContent =
            person.legacyPersonNumber || "Not provided";

        profileLab.textContent =
            person.lab
                ? "Lab " + person.lab
                : "Not provided";

        profileCard.classList.remove(
            "show-sensitive-data"
        );

        toggleSensitiveButton.setAttribute(
            "aria-pressed",
            "false"
        );

        toggleSensitiveButton.lastChild.textContent =
            " Show ID Numbers";

        employeeSelect.value = String(personIndex);

        emptyState.hidden = true;
        noResultsState.hidden = true;
        profileCard.hidden = false;

        window.setTimeout(function () {

            profileCard.scrollIntoView({
                behavior: "smooth",
                block: "nearest"
            });

        }, 80);

    }

    function closePersonnelProfile() {

        selectedPersonnelIndex = null;

        profileCard.hidden = true;
        profileCard.classList.remove(
            "show-sensitive-data"
        );

        employeeSelect.value = "";

        toggleSensitiveButton.setAttribute(
            "aria-pressed",
            "false"
        );

        toggleSensitiveButton.lastChild.textContent =
            " Show ID Numbers";

        if (currentlyFilteredPersonnel.length > 0) {
            emptyState.hidden = false;
        }

    }

    function openPersonnelDirectory() {

        personnelWelcomeCard.hidden = true;
        personnelDirectoryApp.hidden = false;

        openDirectoryButton.setAttribute(
            "aria-expanded",
            "true"
        );

        updateDirectoryResults();

        window.setTimeout(function () {

            personnelDirectoryApp.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        }, 80);

    }

    function closePersonnelDirectory() {

        personnelDirectoryApp.hidden = true;
        personnelWelcomeCard.hidden = false;

        openDirectoryButton.setAttribute(
            "aria-expanded",
            "false"
        );

        closePersonnelProfile();

        roleFilter.value = "all";
        labFilter.value = "all";
        nameSearch.value = "";

        nameResults.hidden = true;
        clearSearchButton.hidden = true;

        window.setTimeout(function () {

            personnelWelcomeCard.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });

        }, 80);

    }

    function resetPersonnelFilters() {

        roleFilter.value = "all";
        labFilter.value = "all";
        nameSearch.value = "";

        closePersonnelProfile();
        updateDirectoryResults();

        nameSearch.focus();

    }

    function toggleSensitiveInformation() {

        const currentlyVisible = profileCard.classList.toggle(
            "show-sensitive-data"
        );

        toggleSensitiveButton.setAttribute(
            "aria-pressed",
            String(currentlyVisible)
        );

        toggleSensitiveButton.lastChild.textContent =
            currentlyVisible
                ? " Hide ID Numbers"
                : " Show ID Numbers";

    }

    openDirectoryButton.addEventListener(
        "click",
        openPersonnelDirectory
    );

    closeDirectoryButton.addEventListener(
        "click",
        closePersonnelDirectory
    );

    roleFilter.addEventListener("change", function () {

        closePersonnelProfile();
        updateDirectoryResults();

    });

    labFilter.addEventListener("change", function () {

        closePersonnelProfile();
        updateDirectoryResults();

    });

    nameSearch.addEventListener("input", function () {

        closePersonnelProfile();
        updateDirectoryResults();

    });

    clearSearchButton.addEventListener("click", function () {

        nameSearch.value = "";
        closePersonnelProfile();
        updateDirectoryResults();
        nameSearch.focus();

    });

    employeeSelect.addEventListener("change", function () {

        if (employeeSelect.value === "") {

            closePersonnelProfile();
            return;

        }

        displayPersonnelProfile(
            Number(employeeSelect.value)
        );

    });

    closeProfileButton.addEventListener(
        "click",
        closePersonnelProfile
    );

    resetFiltersButton.addEventListener(
        "click",
        resetPersonnelFilters
    );

    toggleSensitiveButton.addEventListener(
        "click",
        toggleSensitiveInformation
    );

});

/* ========================================================================== */
/* COLLAPSIBLE REPORT FORMS                                                   */
/* ========================================================================== */

document.addEventListener("DOMContentLoaded", function () {

    const openFormButtons = Array.from(
        document.querySelectorAll(".open-report-form-btn")
    );

    const closeFormButtons = Array.from(
        document.querySelectorAll(".close-report-form-btn")
    );

    const formPanels = Array.from(
        document.querySelectorAll(".collapsible-form-panel")
    );

    function closeAllReportForms(exceptionPanelId = "") {

        formPanels.forEach(function (panel) {

            if (panel.id === exceptionPanelId) {
                return;
            }

            panel.hidden = true;

        });

        openFormButtons.forEach(function (button) {

            const isException =
                button.dataset.formTarget === exceptionPanelId;

            button.setAttribute(
                "aria-expanded",
                isException ? "true" : "false"
            );

            const card = button.closest(".report-option-card");

            if (card) {
                card.classList.toggle(
                    "is-active",
                    isException
                );
            }

        });

    }

    function loadDeferredForm(panel) {

        const frame = panel.querySelector(
            ".deferred-form-frame"
        );

        if (!frame) {
            return;
        }

        /*
         * The src is assigned only the first time the form opens.
         * Closing and reopening the panel does not reload the form.
         */

        if (frame.dataset.loaded === "true") {
            return;
        }

        const formSource = frame.dataset.formSrc;

        if (
            !formSource ||
            formSource.includes(
                "PASTE_TESTER_FORM_EMBED_URL_HERE"
            )
        ) {

            console.error(
                "The embed URL has not been configured for:",
                panel.id
            );

            panel.classList.remove("is-loading");

            const loadingMessage = panel.querySelector(
                ".form-loading-message"
            );

            if (loadingMessage) {
                loadingMessage.textContent =
                    "The form link has not been configured.";
                loadingMessage.style.display = "block";
            }

            return;
        }

        panel.classList.add("is-loading");

        frame.addEventListener(
            "load",
            function () {

                panel.classList.remove("is-loading");

            },
            { once: true }
        );

        frame.src = formSource;
        frame.dataset.loaded = "true";

    }

    function openReportForm(button) {

        const panelId = button.dataset.formTarget;
        const panel = document.getElementById(panelId);

        if (!panel) {
            return;
        }

        const wasAlreadyOpen = !panel.hidden;

        if (wasAlreadyOpen) {

            panel.hidden = true;
            button.setAttribute("aria-expanded", "false");

            const card = button.closest(
                ".report-option-card"
            );

            if (card) {
                card.classList.remove("is-active");
            }

            return;

        }

        closeAllReportForms(panelId);

        panel.hidden = false;
        button.setAttribute("aria-expanded", "true");

        const card = button.closest(".report-option-card");

        if (card) {
            card.classList.add("is-active");
        }

        loadDeferredForm(panel);

        window.setTimeout(function () {

            panel.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        }, 80);

    }

    function closeReportForm(button) {

        const panelId = button.dataset.closeForm;
        const panel = document.getElementById(panelId);

        if (!panel) {
            return;
        }

        panel.hidden = true;

        const matchingOpenButton = document.querySelector(
            '[data-form-target="' + panelId + '"]'
        );

        if (matchingOpenButton) {

            matchingOpenButton.setAttribute(
                "aria-expanded",
                "false"
            );

            const card = matchingOpenButton.closest(
                ".report-option-card"
            );

            if (card) {
                card.classList.remove("is-active");
            }

            window.setTimeout(function () {

                card.scrollIntoView({
                    behavior: "smooth",
                    block: "center"
                });

            }, 80);

        }

    }

    openFormButtons.forEach(function (button) {

        button.addEventListener("click", function () {
            openReportForm(button);
        });

    });

    closeFormButtons.forEach(function (button) {

        button.addEventListener("click", function () {
            closeReportForm(button);
        });

    });

});

/* =========================================================
   R&D TECHNICAL LIBRARY
   Add or edit PDF resources inside the libraryResources array.
   ========================================================= */

const libraryResources = [
    {
        id: 1,
        title: "Work Instructions for Chamber Conditions",
        shortTitle: "Chamber Instructions",
        category: "Chambers",
        type: "Step-by-Step Procedure",
        description:
            "Step-by-step instructions for preparing the equipment, configuring the test setup and executing a chamber set up.",
        revision: "Rev. 1",
        format: "PDF",
        tags: ["chamber", "setup", "density", "verification"],
        openUrl: "https://icumed-my.sharepoint.com/:b:/p/joshua_nunez/IQC7GE8bLCN3SbAQRgCZYcqGAYQPTGkSljGeqLcOTsHWpdQ?e=eH6uQQ",
        downloadUrl: "https://icumed-my.sharepoint.com/:b:/p/joshua_nunez/IQC7GE8bLCN3SbAQRgCZYcqGAYQPTGkSljGeqLcOTsHWpdQ?e=eH6uQQ",
        color: "#005BAA",
        darkColor: "#003F77"
    },

    {
    id: 2,
    title: "Medfusion Occlusion with DPM Guide",
    shortTitle: "MF Occlusion",
    category: "Occlusion",
    type: "Technical Guide",
    description:
        "Step-by-step guide for performing Medfusion occlusion testing using a DPM, including setup, configuration and result verification.",
    revision: "Rev. 1",
    format: "PDF",
    tags: ["medfusion", "occlusion", "DPM", "pressure", "verification"],
    openUrl: "https://icumed-my.sharepoint.com/:b:/r/personal/joshua_nunez_icumed_com/Documents/ICU%20Tools/Knowledge%20Center/Medfusion%20Occlusion%20with%20DPM%20Guide.pdf?d=w632649661ae644e08602c9d846d9958b&csf=1&web=1&e=semWwX",
    downloadUrl: "https://icumed-my.sharepoint.com/:b:/r/personal/joshua_nunez_icumed_com/Documents/ICU%20Tools/Knowledge%20Center/Medfusion%20Occlusion%20with%20DPM%20Guide.pdf?d=w632649661ae644e08602c9d846d9958b&csf=1&web=1&e=semWwX",
    color: "#3178A8",
    darkColor: "#205171"
    },

    {
        id: 3,
        title: "Vacuum Sphere Guide",
        shortTitle: "Vacuum Sphere",
        category: "Spheres",
        type: "Reference Guide",
        description:
            "Reference guide covering vacuum sphere selection, identification and usage during verification activities.",
        revision: "Rev. 1",
        format: "PDF",
        tags: ["vacuum", "sphere", "reference", "verification"],
        openUrl: "https://icumed-my.sharepoint.com/:b:/p/joshua_nunez/IQBeFd6WkaJvTJ8cxNnuQp5eAY9EzlI7M-iCgkDUqg3InRs?e=9WlJDh",
        downloadUrl: "https://icumed-my.sharepoint.com/:b:/p/joshua_nunez/IQBeFd6WkaJvTJ8cxNnuQp5eAY9EzlI7M-iCgkDUqg3InRs?e=9WlJDh",
        color: "#416F57",
        darkColor: "#294A39"
    },

    {
        id: 4,
        title: "Pressure Sphere Guide",
        shortTitle: "Pressure Sphere",
        category: "Spheres",
        type: "Reference Guide",
        description:
            "Reference document for selecting and applying pressure spheres during testing and verification procedures.",
        revision: "Rev. 1",
        format: "PDF",
        tags: ["pressure", "sphere", "reference", "testing"],
        openUrl: "https://icumed-my.sharepoint.com/:b:/p/joshua_nunez/IQBtAJKEh2fLSKHHymHe3pW3AfTL9k8Kt1-9tU0godRBSGU?e=gZPh5w",
        downloadUrl: "https://icumed-my.sharepoint.com/:b:/p/joshua_nunez/IQBtAJKEh2fLSKHHymHe3pW3AfTL9k8Kt1-9tU0godRBSGU?e=gZPh5w",
        color: "#527D68",
        darkColor: "#345142"
    },

    {
        id: 5,
        title: "Wireless Configuration 360",
        shortTitle: "Wi-Fi 360",
        category: "Pumps",
        type: "Configuration Guide",
        description:
            "Instructions for configuring wireless communication settings on PLUM 360 devices.",
        revision: "Rev. 1",
        format: "PDF",
        tags: ["wireless", "configuration", "PLUM 360", "network"],
        openUrl: "https://icumed-my.sharepoint.com/:b:/p/joshua_nunez/IQBLuyGhtuxLTK3R2PXX3ImLAT8whVm1fghGHD1HrgvIo1I?e=lolnGW",
        downloadUrl: "https://icumed-my.sharepoint.com/:b:/p/joshua_nunez/IQBLuyGhtuxLTK3R2PXX3ImLAT8whVm1fghGHD1HrgvIo1I?e=lolnGW",
        color: "#A36B42",
        darkColor: "#704626"
    },

    {
        id: 6,
        title: "Wireless Configuration Duo",
        shortTitle: "Wi-Fi Duo",
        category: "Pumps",
        type: "Configuration Guide",
        description:
            "Quick guide for configuring wireless connectivity and communication settings on PLUM Duo devices.",
        revision: "Rev. 1",
        format: "PDF",
        tags: ["wireless", "configuration", "plum duo", "network"],
        openUrl: "https://icumed-my.sharepoint.com/:b:/p/joshua_nunez/IQAxJq0cwN3bRoNhCRNLCDbUAZixxJTHIK8IiSpcFV2jabg?e=symcLT",
        downloadUrl: "https://icumed-my.sharepoint.com/:b:/p/joshua_nunez/IQAxJq0cwN3bRoNhCRNLCDbUAZixxJTHIK8IiSpcFV2jabg?e=symcLT",
        color: "#B47A4C",
        darkColor: "#7D4F2C"
    },

    {
        id: 7,
        title: "PLUM 360 Test Preparation Cassette Performance",
        shortTitle: "Cassette Performance Test",
        category: "Pumps",
        type: "Training Material",
        description:
            "Preparation guide for PLUM 360 verification activities, required equipment and initial test configuration for cassette performance.",
        revision: "Rev. 3",
        format: "PDF",
        tags: ["PLUM 360", "pump", "setup", "verification", "cassette"],
        openUrl: "https://icumed-my.sharepoint.com/:b:/r/personal/joshua_nunez_icumed_com/Documents/ICU%20Tools/Knowledge%20Center/Cassette%20Performance%20Test.pdf?d=w4e23b8ce817e4d8b88c40d6b94553df2&csf=1&web=1&e=ZWY1nN",
        downloadUrl: "https://icumed-my.sharepoint.com/:b:/r/personal/joshua_nunez_icumed_com/Documents/ICU%20Tools/Knowledge%20Center/Cassette%20Performance%20Test.pdf?d=w4e23b8ce817e4d8b88c40d6b94553df2&csf=1&web=1&e=ZWY1nN",
        color: "#684B7F",
        darkColor: "#49345A"
    },

    {
    id: 8,
    title: "WI - Full PVT for CADD (Spanish Version)",
    shortTitle: "CADD PVT",
    category: "Pumps",
    type: "Work Instruction",
    description:
        "Spanish work instruction covering the complete Production Verification Test (PVT) procedure for CADD devices, including setup, execution and documentation requirements.",
    revision: "Rev. 1",
    format: "PDF",
    tags: ["CADD", "PVT", "work instruction", "verification", "spanish"],
    openUrl: "https://icumed-my.sharepoint.com/:b:/p/joshua_nunez/IQD8Is_QWo_TQYM9DnH8NN9iAeFaCd2v_q_rgp0ljZsbwTE?e=VUOOYy",
    downloadUrl: "https://icumed-my.sharepoint.com/:b:/p/joshua_nunez/IQD8Is_QWo_TQYM9DnH8NN9iAeFaCd2v_q_rgp0ljZsbwTE?e=VUOOYy",
    color: "#795A91",
    darkColor: "#513B63"
    },

    {
        id: 9,
        title: "Medfusion Occlusion without DPM Guide",
        shortTitle: "MF Occl. No DPM",
        category: "Occlusion",
        type: "Technical Guide",
        description:
            "Guide for performing Medfusion occlusion testing without a DPM, including setup requirements, test execution and result evaluation.",
        revision: "Rev. 1",
        format: "PDF",
        tags: ["Medfusion", "occlusion", "without DPM", "verification", "guide"],
        openUrl: "https://icumed-my.sharepoint.com/:b:/p/joshua_nunez/IQCcnTYrji-KQYqjHSFKJbXDARWjP42Zz0LSprfI_eCTDHk?e=GxbbkQ",
        downloadUrl: "https://icumed-my.sharepoint.com/:b:/p/joshua_nunez/IQCcnTYrji-KQYqjHSFKJbXDARWjP42Zz0LSprfI_eCTDHk?e=GxbbkQ",
        color: "#446B8C",
        darkColor: "#2B485F"
    },


    {
        id: 10,
        title: "Good Documentation Practices",
        shortTitle: "Pending",
        category: "Documentation",
        type: "Documentation Guide",
        description:
            "Reference for maintaining complete, traceable and accurate verification records using good documentation practices.",
        revision: "Rev. 2",
        format: "PDF",
        tags: ["GDP", "documentation", "records", "compliance"],
        openUrl: "pdfs/good-documentation-practices.pdf",
        downloadUrl: "pdfs/good-documentation-practices.pdf",
        color: "#8B5C4C",
        darkColor: "#5E3C31"
    },

    {
        id: 11,
        title: "Verification Evidence Requirements",
        shortTitle: "Pending",
        category: "Documentation",
        type: "Documentation Guide",
        description:
            "Guidance for collecting, organizing and reviewing objective evidence during system verification testing.",
        revision: "Rev. 1",
        format: "PDF",
        tags: ["evidence", "documentation", "photos", "verification"],
        openUrl: "pdfs/verification-evidence-requirements.pdf",
        downloadUrl: "pdfs/verification-evidence-requirements.pdf",
        color: "#9E6957",
        darkColor: "#6A4337"
    },

    {
        id: 12,
        title: "System Verification Laboratory Orientation",
        shortTitle: "Pending",
        category: "General",
        type: "Training Material",
        description:
            "General introduction to laboratory resources, verification workflows, equipment handling and available technical support.",
        revision: "Rev. 1",
        format: "PDF",
        tags: ["training", "laboratory", "orientation", "workflow"],
        openUrl: "pdfs/laboratory-orientation.pdf",
        downloadUrl: "pdfs/laboratory-orientation.pdf",
        color: "#3F6985",
        darkColor: "#29475D"
    }
];


/* =========================================================
   LIBRARY ELEMENTS
   ========================================================= */

const librarySearch = document.getElementById("librarySearch");
const libraryCategory = document.getElementById("libraryCategory");
const libraryShelves = document.getElementById("libraryShelves");
const libraryResultCount = document.getElementById("libraryResultCount");
const libraryCurrentFilter = document.getElementById("libraryCurrentFilter");
const libraryEmptyState = document.getElementById("libraryEmptyState");
const clearLibrarySearch = document.getElementById("clearLibrarySearch");
const resetLibraryFilters = document.getElementById("resetLibraryFilters");

const resourceModal = document.getElementById("resourceModal");
const closeResourceModal = document.getElementById("closeResourceModal");

const modalBookPreview = document.getElementById("modalBookPreview");
const modalBookCategory = document.getElementById("modalBookCategory");
const modalBookShortTitle = document.getElementById("modalBookShortTitle");

const modalResourceType = document.getElementById("modalResourceType");
const modalResourceTitle = document.getElementById("modalResourceTitle");
const modalResourceDescription = document.getElementById("modalResourceDescription");
const modalResourceCategory = document.getElementById("modalResourceCategory");
const modalResourceFormat = document.getElementById("modalResourceFormat");
const modalResourceRevision = document.getElementById("modalResourceRevision");
const modalResourceTags = document.getElementById("modalResourceTags");

const openResourceButton = document.getElementById("openResourceButton");
const downloadResourceButton = document.getElementById("downloadResourceButton");


/* =========================================================
   NORMALIZE TEXT
   Allows search without considering accents or uppercase.
   ========================================================= */

function normalizeLibraryText(text) {
    return text
        .toString()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();
}


/* =========================================================
   CREATE BOOK
   ========================================================= */

function createLibraryBook(resource, index) {

    const book = document.createElement("button");

    book.type = "button";
    book.className = "library-book";

    const heightVariation = 135 + ((resource.id * 13) % 38);
    const widthVariation = 48 + ((resource.id * 7) % 19);

    book.style.setProperty("--book-color", resource.color);
    book.style.setProperty("--book-dark", resource.darkColor);
    book.style.setProperty("--book-height", `${heightVariation}px`);
    book.style.setProperty("--book-width", `${widthVariation}px`);
    book.style.animationDelay = `${index * 55}ms`;

    book.setAttribute(
        "aria-label",
        `Open details for ${resource.title}`
    );

    book.innerHTML = `
        <span class="book-spine-text">
            ${resource.shortTitle}
        </span>

        <span class="book-category-mark"></span>

        <span class="book-tooltip">
            <strong>${resource.title}</strong>
            <span>${resource.category} · ${resource.type}</span>
        </span>
    `;

    book.addEventListener("click", () => {
        openLibraryResource(resource);
    });

    return book;
}


/* =========================================================
   CREATE DECORATIVE STACK
   ========================================================= */

function createDecorativeBookStack() {

    const stack = document.createElement("div");

    stack.className = "book-stack";
    stack.setAttribute("aria-hidden", "true");

    stack.innerHTML = `
        <span></span>
        <span></span>
        <span></span>
    `;

    return stack;
}


/* =========================================================
   RENDER SHELVES
   Change resourcesPerShelf if you want more or fewer books
   on each shelf.
   ========================================================= */

function renderLibrary(resources) {

    if (!libraryShelves) {
        return;
    }

    libraryShelves.innerHTML = "";

    const resourcesPerShelf = 8;

    if (resources.length === 0) {

        libraryShelves.hidden = true;
        libraryEmptyState.hidden = false;

        updateLibraryResultInformation(0);

        return;
    }

    libraryShelves.hidden = false;
    libraryEmptyState.hidden = true;

    for (
        let startIndex = 0;
        startIndex < resources.length;
        startIndex += resourcesPerShelf
    ) {

        const shelf = document.createElement("div");
        shelf.className = "library-shelf";

        const shelfResources = resources.slice(
            startIndex,
            startIndex + resourcesPerShelf
        );

        shelfResources.forEach((resource, index) => {

            const book = createLibraryBook(
                resource,
                startIndex + index
            );

            shelf.appendChild(book);

        });

        /*
         Add a decorative horizontal stack when the shelf
         has enough space.
        */

        if (shelfResources.length < resourcesPerShelf) {
            shelf.appendChild(createDecorativeBookStack());
        }

        libraryShelves.appendChild(shelf);

    }

    updateLibraryResultInformation(resources.length);
}


/* =========================================================
   UPDATE RESULT TEXT
   ========================================================= */

function updateLibraryResultInformation(resultTotal) {

    const selectedCategory = libraryCategory.value;
    const searchTerm = librarySearch.value.trim();

    libraryResultCount.textContent =
        `${resultTotal} ${resultTotal === 1 ? "resource" : "resources"} available`;

    if (selectedCategory === "all" && searchTerm === "") {

        libraryCurrentFilter.textContent =
            "Showing the complete technical collection.";

        return;
    }

    const filterDescriptions = [];

    if (selectedCategory !== "all") {
        filterDescriptions.push(`Category: ${selectedCategory}`);
    }

    if (searchTerm !== "") {
        filterDescriptions.push(`Search: “${searchTerm}”`);
    }

    libraryCurrentFilter.textContent =
        filterDescriptions.join(" · ");
}


/* =========================================================
   FILTER RESOURCES
   ========================================================= */

function filterLibraryResources() {

    const searchTerm = normalizeLibraryText(
        librarySearch.value
    );

    const selectedCategory = libraryCategory.value;

    const filteredResources = libraryResources.filter(resource => {

        const matchesCategory =
            selectedCategory === "all" ||
            resource.category === selectedCategory;

        const searchableContent = normalizeLibraryText([
            resource.title,
            resource.shortTitle,
            resource.category,
            resource.type,
            resource.description,
            ...resource.tags
        ].join(" "));

        const matchesSearch =
            searchTerm === "" ||
            searchableContent.includes(searchTerm);

        return matchesCategory && matchesSearch;

    });

    clearLibrarySearch.classList.toggle(
        "visible",
        librarySearch.value.length > 0
    );

    renderLibrary(filteredResources);
}


/* =========================================================
   OPEN RESOURCE MODAL
   ========================================================= */

function openLibraryResource(resource) {

    modalBookPreview.style.setProperty(
        "--modal-book-color",
        resource.color
    );

    modalBookPreview.style.setProperty(
        "--modal-book-dark",
        resource.darkColor
    );

    modalBookCategory.textContent = resource.category.toUpperCase();
    modalBookShortTitle.textContent = resource.shortTitle;

    modalResourceType.textContent = resource.type.toUpperCase();
    modalResourceTitle.textContent = resource.title;
    modalResourceDescription.textContent = resource.description;
    modalResourceCategory.textContent = resource.category;
    modalResourceFormat.textContent = resource.format;
    modalResourceRevision.textContent = resource.revision;

    modalResourceTags.innerHTML = "";

    resource.tags.forEach(tag => {

        const tagElement = document.createElement("span");
        tagElement.textContent = tag;

        modalResourceTags.appendChild(tagElement);

    });

    openResourceButton.href = resource.openUrl;
    downloadResourceButton.href = resource.downloadUrl;

    /*
     SharePoint or OneDrive links may not honor the HTML
     download attribute. In that case the file permissions
     determine whether it opens or downloads.
    */

    if (
        resource.downloadUrl.includes("sharepoint.com") ||
        resource.downloadUrl.includes("onedrive")
    ) {
        downloadResourceButton.removeAttribute("download");
        downloadResourceButton.setAttribute(
            "target",
            "_blank"
        );
        downloadResourceButton.setAttribute(
            "rel",
            "noopener noreferrer"
        );
    } else {
        downloadResourceButton.setAttribute(
            "download",
            ""
        );
        downloadResourceButton.removeAttribute("target");
    }

    resourceModal.classList.add("open");
    resourceModal.setAttribute("aria-hidden", "false");

    document.body.classList.add("modal-open");

    closeResourceModal.focus();
}


/* =========================================================
   CLOSE RESOURCE MODAL
   ========================================================= */

function closeLibraryResource() {

    resourceModal.classList.remove("open");
    resourceModal.setAttribute("aria-hidden", "true");

    document.body.classList.remove("modal-open");
}


/* =========================================================
   EVENT LISTENERS
   ========================================================= */

if (librarySearch) {

    librarySearch.addEventListener(
        "input",
        filterLibraryResources
    );

}

if (libraryCategory) {

    libraryCategory.addEventListener(
        "change",
        filterLibraryResources
    );

}

if (clearLibrarySearch) {

    clearLibrarySearch.addEventListener("click", () => {

        librarySearch.value = "";
        librarySearch.focus();

        filterLibraryResources();

    });

}

if (resetLibraryFilters) {

    resetLibraryFilters.addEventListener("click", () => {

        librarySearch.value = "";
        libraryCategory.value = "all";

        filterLibraryResources();

    });

}

if (closeResourceModal) {

    closeResourceModal.addEventListener(
        "click",
        closeLibraryResource
    );

}

document.querySelectorAll("[data-close-modal]").forEach(element => {

    element.addEventListener(
        "click",
        closeLibraryResource
    );

});

document.addEventListener("keydown", event => {

    if (
        event.key === "Escape" &&
        resourceModal.classList.contains("open")
    ) {
        closeLibraryResource();
    }

});


/* =========================================================
   INITIAL RENDER
   ========================================================= */

renderLibrary(libraryResources);


/* =====================================================
   TEST SCHEDULE CALCULATOR
===================================================== */

document.addEventListener("DOMContentLoaded", function () {

    const startModeButtons = document.querySelectorAll(
        ".schedule-mode-button"
    );

    const startNowButton = document.getElementById(
        "scheduleStartNowButton"
    );

    const customStartButton = document.getElementById(
        "scheduleCustomStartButton"
    );

    const todayField = document.getElementById(
        "scheduleTodayField"
    );

    const customField = document.getElementById(
        "scheduleCustomField"
    );

    const todayTimeInput = document.getElementById(
        "scheduleTodayTime"
    );

    const customDateTimeInput = document.getElementById(
        "scheduleCustomDateTime"
    );

    const testNameInput = document.getElementById(
        "scheduleTestName"
    );

    const totalTimeInput = document.getElementById(
        "scheduleTotalTime"
    );

    const initialTimeInput = document.getElementById(
        "scheduleInitialTime"
    );

    const finalTimeInput = document.getElementById(
        "scheduleFinalTime"
    );

    const calculateButton = document.getElementById(
        "scheduleCalculateButton"
    );

    const clearButton = document.getElementById(
        "scheduleClearButton"
    );

    const errorElement = document.getElementById(
        "scheduleError"
    );

    const scheduleStatus = document.getElementById(
        "scheduleStatus"
    );

    const scheduleEmpty = document.getElementById(
        "scheduleEmpty"
    );

    const scheduleResults = document.getElementById(
        "scheduleResults"
    );

    const scheduleResultBadge = document.getElementById(
        "scheduleResultBadge"
    );

    if (
        !calculateButton ||
        !totalTimeInput ||
        !initialTimeInput ||
        !finalTimeInput
    ) {
        return;
    }

    let selectedStartMode = "now";

    setCurrentTime();
    setDefaultCustomDateTime();

    startModeButtons.forEach(function (button) {

        button.addEventListener("click", function () {

            startModeButtons.forEach(function (modeButton) {
                modeButton.classList.remove("active");
            });

            button.classList.add("active");

            selectedStartMode = button.dataset.scheduleMode;

            if (selectedStartMode === "now") {

                todayField.classList.remove("hidden");
                customField.classList.add("hidden");

                setCurrentTime();

            } else {

                todayField.classList.add("hidden");
                customField.classList.remove("hidden");

                if (!customDateTimeInput.value) {
                    setDefaultCustomDateTime();
                }

            }

            clearScheduleMessage();

        });

    });

    calculateButton.addEventListener("click", calculateSchedule);

    clearButton.addEventListener("click", clearSchedule);

    [
        totalTimeInput,
        initialTimeInput,
        finalTimeInput
    ].forEach(function (input) {

        input.addEventListener("blur", function () {

            const seconds = parseDurationToSeconds(input.value);

            if (seconds !== null) {
                input.value = formatDuration(seconds);
            }

        });

        input.addEventListener("input", clearScheduleMessage);

    });

    function calculateSchedule() {

        clearScheduleMessage();

        const totalSeconds = parseDurationToSeconds(
            totalTimeInput.value
        );

        const initialSeconds = parseDurationToSeconds(
            initialTimeInput.value
        );

        const finalSeconds = parseDurationToSeconds(
            finalTimeInput.value
        );

        if (totalSeconds === null || totalSeconds <= 0) {

            showScheduleError(
                "Enter a valid total test time using HH:MM:SS."
            );

            totalTimeInput.focus();
            return;

        }

        if (initialSeconds === null || initialSeconds < 0) {

            showScheduleError(
                "Enter a valid initial time using HH:MM:SS."
            );

            initialTimeInput.focus();
            return;

        }

        if (finalSeconds === null || finalSeconds < 0) {

            showScheduleError(
                "Enter a valid final time using HH:MM:SS."
            );

            finalTimeInput.focus();
            return;

        }

        const measurementSeconds =
            initialSeconds + finalSeconds;

        if (measurementSeconds > totalSeconds) {

            showScheduleError(
                "T. Initial plus T. Final cannot be greater than the total test time."
            );

            return;

        }

        const startDate = getSelectedStartDate();

        if (!startDate || Number.isNaN(startDate.getTime())) {

            showScheduleError(
                "Select a valid test start date and time."
            );

            return;

        }

        const recirculationSeconds =
            totalSeconds - initialSeconds - finalSeconds;

        const recirculationStartDate = new Date(
            startDate.getTime() + initialSeconds * 1000
        );

        const finalStartDate = new Date(
            startDate.getTime() +
            (totalSeconds - finalSeconds) * 1000
        );

        const completeDate = new Date(
            startDate.getTime() + totalSeconds * 1000
        );

        displayScheduleResults({
            startDate: startDate,
            recirculationStartDate: recirculationStartDate,
            finalStartDate: finalStartDate,
            completeDate: completeDate,
            totalSeconds: totalSeconds,
            initialSeconds: initialSeconds,
            recirculationSeconds: recirculationSeconds,
            finalSeconds: finalSeconds
        });

    }

    function getSelectedStartDate() {

        if (selectedStartMode === "custom") {

            if (!customDateTimeInput.value) {
                return null;
            }

            return new Date(customDateTimeInput.value);

        }

        if (!todayTimeInput.value) {
            return null;
        }

        const timeParts = todayTimeInput.value.split(":");

        const startDate = new Date();

        startDate.setHours(
            Number(timeParts[0]),
            Number(timeParts[1]),
            Number(timeParts[2] || 0),
            0
        );

        return startDate;

    }

    function displayScheduleResults(data) {

        const {
            startDate,
            recirculationStartDate,
            finalStartDate,
            completeDate,
            totalSeconds,
            initialSeconds,
            recirculationSeconds,
            finalSeconds
        } = data;

        scheduleEmpty.classList.add("hidden");
        scheduleResults.classList.remove("hidden");

        scheduleStatus.textContent = "Schedule calculated";
        scheduleStatus.className = "schedule-status ready";

        scheduleResultBadge.textContent = "Calculated";
        scheduleResultBadge.classList.add("calculated");

        document.getElementById(
            "scheduleInitialResult"
        ).textContent = formatDuration(initialSeconds);

        document.getElementById(
            "scheduleRecirculationResult"
        ).textContent = formatDuration(recirculationSeconds);

        document.getElementById(
            "scheduleFinalResult"
        ).textContent = formatDuration(finalSeconds);

        document.getElementById(
            "scheduleTotalResult"
        ).textContent = formatDuration(totalSeconds);

        document.getElementById(
            "scheduleInitialStartDate"
        ).textContent = formatDateTime(startDate);

        document.getElementById(
            "scheduleRecirculationStartDate"
        ).textContent = formatDateTime(recirculationStartDate);

        document.getElementById(
            "scheduleFinalStartDate"
        ).textContent = formatDateTime(finalStartDate);

        document.getElementById(
            "scheduleCompleteDate"
        ).textContent = formatDateTime(completeDate);

        document.getElementById(
            "scheduleFinalStartHighlight"
        ).textContent = formatDateTime(finalStartDate);

        document.getElementById(
            "scheduleFinalStartRelative"
        ).textContent =
            "Begins " +
            formatDuration(totalSeconds - finalSeconds) +
            " after the initial test start.";

        document.getElementById(
            "scheduleRecirculationDurationText"
        ).textContent =
            "Recirculate for " +
            formatDuration(recirculationSeconds);

        document.getElementById(
            "scheduleFinalDurationText"
        ).textContent =
            "Run final measurements for " +
            formatDuration(finalSeconds);

        const testName =
            testNameInput.value.trim() || "This test";

        document.getElementById(
            "scheduleReminder"
        ).textContent =
            testName +
            " must begin final measurements on " +
            formatDateTime(finalStartDate) +
            " and will complete on " +
            formatDateTime(completeDate) +
            ".";

        updateProgressBar(
            totalSeconds,
            initialSeconds,
            recirculationSeconds,
            finalSeconds
        );

    }

    function updateProgressBar(
        totalSeconds,
        initialSeconds,
        recirculationSeconds,
        finalSeconds
    ) {

        const initialPercentage =
            (initialSeconds / totalSeconds) * 100;

        const recirculationPercentage =
            (recirculationSeconds / totalSeconds) * 100;

        const finalPercentage =
            (finalSeconds / totalSeconds) * 100;

        document.getElementById(
            "scheduleProgressInitial"
        ).style.width = initialPercentage + "%";

        document.getElementById(
            "scheduleProgressRecirculation"
        ).style.width = recirculationPercentage + "%";

        document.getElementById(
            "scheduleProgressFinal"
        ).style.width = finalPercentage + "%";

    }

    function parseDurationToSeconds(value) {

        if (typeof value !== "string") {
            return null;
        }

        const cleanedValue = value.trim();

        const match = cleanedValue.match(
            /^(\d+):([0-5]\d):([0-5]\d)$/
        );

        if (!match) {
            return null;
        }

        const hours = Number(match[1]);
        const minutes = Number(match[2]);
        const seconds = Number(match[3]);

        return (
            hours * 3600 +
            minutes * 60 +
            seconds
        );

    }

    function formatDuration(totalSeconds) {

        const safeSeconds = Math.max(
            0,
            Math.floor(totalSeconds)
        );

        const hours = Math.floor(safeSeconds / 3600);

        const minutes = Math.floor(
            (safeSeconds % 3600) / 60
        );

        const seconds = safeSeconds % 60;

        return (
            String(hours).padStart(2, "0") +
            ":" +
            String(minutes).padStart(2, "0") +
            ":" +
            String(seconds).padStart(2, "0")
        );

    }

    function formatDateTime(date) {

        const dateFormatter = new Intl.DateTimeFormat(
            "en-US",
            {
                weekday: "short",
                month: "short",
                day: "2-digit",
                year: "numeric"
            }
        );

        const timeFormatter = new Intl.DateTimeFormat(
            "en-US",
            {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: true
            }
        );

        return (
            dateFormatter.format(date) +
            " · " +
            timeFormatter.format(date)
        );

    }

    function setCurrentTime() {

        const now = new Date();

        todayTimeInput.value =
            String(now.getHours()).padStart(2, "0") +
            ":" +
            String(now.getMinutes()).padStart(2, "0") +
            ":" +
            String(now.getSeconds()).padStart(2, "0");

    }

    function setDefaultCustomDateTime() {

        const now = new Date();

        now.setMinutes(
            now.getMinutes() - now.getTimezoneOffset()
        );

        customDateTimeInput.value =
            now.toISOString().slice(0, 19);

    }

    function showScheduleError(message) {

        errorElement.textContent = message;

        scheduleStatus.textContent = "Check values";
        scheduleStatus.className = "schedule-status error";

    }

    function clearScheduleMessage() {

        errorElement.textContent = "";

        if (scheduleResults.classList.contains("hidden")) {

            scheduleStatus.textContent = "Waiting for values";
            scheduleStatus.className = "schedule-status neutral";

        }

    }

    function clearSchedule() {

        testNameInput.value = "";

        totalTimeInput.value = "96:00:00";
        initialTimeInput.value = "03:05:00";
        finalTimeInput.value = "03:05:00";

        selectedStartMode = "now";

        startModeButtons.forEach(function (button) {
            button.classList.remove("active");
        });

        startNowButton.classList.add("active");

        todayField.classList.remove("hidden");
        customField.classList.add("hidden");

        setCurrentTime();
        setDefaultCustomDateTime();

        errorElement.textContent = "";

        scheduleResults.classList.add("hidden");
        scheduleEmpty.classList.remove("hidden");

        scheduleStatus.textContent = "Waiting for values";
        scheduleStatus.className = "schedule-status neutral";

        scheduleResultBadge.textContent = "Not calculated";
        scheduleResultBadge.classList.remove("calculated");

    }

});


/* ============================================
   R&D TOOLS LIBRARY
   INTERACTIVE TRANSPARENT GLOBE
============================================ */

(function () {

    const stage = document.getElementById("globe-stage");
    const canvas = document.getElementById("globe-canvas");
    const labelsContainer = document.getElementById("globe-labels");
    const detail = document.getElementById("globe-detail");

    if (!stage || !canvas || !labelsContainer || !detail) {
        return;
    }

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    /* =====================================
       NAVIGATION SECTIONS
    ===================================== */

    const sections = [

        {
            name: "Information Tools",
            description: "Engineering resources and chamber profiles.",
            url: "informationTools.html",
            lat: 15,
            lon: 0
        },

        {
            name: "T12",
            description: "Procedures and reference materials.",
            url: "t12.html",
            lat: 48,
            lon: 75
        },

        {
            name: "Excel Tools",
            description: "Verification spreadsheets and analysis.",
            url: "analysisExcel.html",
            lat: -20,
            lon: 140
        },

        {
            name: "Shift Concerns",
            description: "Shift reporting and observations.",
            url: "concerns.html",
            lat: -43,
            lon: 220
        },

        {
            name: "Knowledge Center",
            description: "Guides and technical documentation.",
            url: "knowledgeCenter.html",
            lat: 33,
            lon: 290
        }

    ];

    /* =====================================
       GLOBE CONFIGURATION
    ===================================== */

    let yaw = 0.15;
    let pitch = -0.22;

    let dragging = false;

    let previousX = 0;
    let previousY = 0;

    let resumeTime = 0;
    let lastFrame = 0;

    let width = 0;
    let height = 0;

    const rotationSpeed = 0.00017;
    const dragSensitivity = 0.009;

    /* =====================================
   TRAVELING CONNECTION EFFECT
    ===================================== */

    const connectionSpeed = 0.00012;

    const trailLength = 0.32;

    const connectionColor = {
        r: 0,
        g: 91,
        b: 170
    };

    let connectionProgress = 0;
    let connectionIndex = 0;

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    /* =====================================
       CREATE NAVIGATION LABELS
    ===================================== */

    const buttons = sections.map(section => {

        const button = document.createElement("a");

        button.className = "globe-label";
        button.href = section.url;
        button.textContent = section.name;

        button.setAttribute(
            "aria-label",
            "Open " + section.name
        );

        button.addEventListener("mouseenter", () => {
            showDescription(section);
        });

        button.addEventListener("focus", () => {
            showDescription(section);
        });

        button.addEventListener("click", () => {
            showDescription(section);
        });

        labelsContainer.appendChild(button);

        return button;

    });

    /* =====================================
       SECTION DESCRIPTION
    ===================================== */

    function showDescription(section) {

        detail.replaceChildren();

        const title = document.createElement("strong");
        title.textContent = section.name;

        detail.appendChild(title);

        detail.appendChild(
            document.createTextNode(
                " · " + section.description
            )
        );

    }

    /* =====================================
       CANVAS RESIZE
    ===================================== */

    function resizeCanvas() {

        const bounds = stage.getBoundingClientRect();

        width = bounds.width;
        height = bounds.height;

        const pixelRatio = Math.min(
            window.devicePixelRatio || 1,
            2
        );

        canvas.width = Math.round(width * pixelRatio);
        canvas.height = Math.round(height * pixelRatio);

        ctx.setTransform(
            pixelRatio,
            0,
            0,
            pixelRatio,
            0,
            0
        );

    }

    /* =====================================
       3D SPHERE PROJECTION
    ===================================== */

    function projectPoint(latitude, longitude, radius) {

        const lat = latitude * Math.PI / 180;
        const lon = longitude * Math.PI / 180 + yaw;

        const x = Math.cos(lat) * Math.sin(lon);
        const y = Math.sin(lat);
        const z = Math.cos(lat) * Math.cos(lon);

        return {

            x: x * radius,

            y: (
                y * Math.cos(pitch) -
                z * Math.sin(pitch)
            ) * radius,

            z:
                y * Math.sin(pitch) +
                z * Math.cos(pitch)

        };

    }

    /* =====================================
       DRAW GLOBE GRID
    ===================================== */

    function drawGrid(centerX, centerY, radius) {

        for (const side of [-1, 1]) {

            // Latitude lines

            for (let lat = -75; lat <= 75; lat += 15) {

                ctx.beginPath();

                let drawing = false;

                for (let lon = 0; lon <= 360; lon += 2) {

                    const point = projectPoint(
                        lat,
                        lon,
                        radius
                    );

                    const visibleSide =
                        point.z >= 0 ? 1 : -1;

                    if (visibleSide === side) {

                        const x = centerX + point.x;
                        const y = centerY - point.y;

                        if (!drawing) {
                            ctx.moveTo(x, y);
                        } else {
                            ctx.lineTo(x, y);
                        }

                        drawing = true;

                    } else {

                        drawing = false;

                    }

                }

                ctx.strokeStyle =
                    side === 1
                        ? "rgba(102,143,174,0.61)"
                        : "rgba(158,184,203,0.24)";

                ctx.lineWidth =
                    side === 1 ? 0.85 : 0.65;

                ctx.stroke();

            }

            // Longitude lines

            for (let lon = 0; lon < 360; lon += 15) {

                ctx.beginPath();

                let drawing = false;

                for (let lat = -90; lat <= 90; lat += 2) {

                    const point = projectPoint(
                        lat,
                        lon,
                        radius
                    );

                    const visibleSide =
                        point.z >= 0 ? 1 : -1;

                    if (visibleSide === side) {

                        const x = centerX + point.x;
                        const y = centerY - point.y;

                        if (!drawing) {
                            ctx.moveTo(x, y);
                        } else {
                            ctx.lineTo(x, y);
                        }

                        drawing = true;

                    } else {

                        drawing = false;

                    }

                }

                ctx.strokeStyle =
                    side === 1
                        ? "rgba(102,143,174,0.61)"
                        : "rgba(158,184,203,0.24)";

                ctx.lineWidth =
                    side === 1 ? 0.85 : 0.65;

                ctx.stroke();

            }

        }

    }

    /* =====================================
       DRAW OUTER SPHERE
    ===================================== */

    function drawSphereOutline(centerX, centerY, radius) {

        ctx.beginPath();

        ctx.arc(
            centerX,
            centerY,
            radius,
            0,
            Math.PI * 2
        );

        ctx.strokeStyle = "rgba(119,155,183,0.51)";
        ctx.lineWidth = 1;

        ctx.stroke();

    }

    /* =====================================
   ANIMATED CONNECTION TRAIL
===================================== */

function drawConnection(centerX, centerY, radius, deltaTime) {

    if (!reducedMotion.matches) {
        connectionProgress += deltaTime * connectionSpeed;
    }

    if (connectionProgress >= 1) {

        connectionProgress -= 1;

        connectionIndex =
            (connectionIndex + 1) % sections.length;

    }

    const start = sections[connectionIndex];

    const end = sections[
        (connectionIndex + 1) % sections.length
    ];

    // Convert latitude and longitude into a 3D vector

    function toVector(lat, lon) {

        const a = lat * Math.PI / 180;
        const b = lon * Math.PI / 180;

        return {
            x: Math.cos(a) * Math.sin(b),
            y: Math.sin(a),
            z: Math.cos(a) * Math.cos(b)
        };

    }

    const a = toVector(start.lat, start.lon);
    const b = toVector(end.lat, end.lon);

    // Interpolate along the spherical surface

    function interpolate(t) {

        const dot = Math.max(
            -1,
            Math.min(
                1,
                a.x * b.x + a.y * b.y + a.z * b.z
            )
        );

        const angle = Math.acos(dot);

        let x, y, z;

        if (angle < 0.0001) {

            x = a.x;
            y = a.y;
            z = a.z;

        } else {

            const sinAngle = Math.sin(angle);

            const weightA =
                Math.sin((1 - t) * angle) / sinAngle;

            const weightB =
                Math.sin(t * angle) / sinAngle;

            x = weightA * a.x + weightB * b.x;
            y = weightA * a.y + weightB * b.y;
            z = weightA * a.z + weightB * b.z;

        }

        // Apply globe rotation

        const rotatedX =
            x * Math.cos(yaw) + z * Math.sin(yaw);

        const rotatedZ =
            -x * Math.sin(yaw) + z * Math.cos(yaw);

        const rotatedY =
            y * Math.cos(pitch) -
            rotatedZ * Math.sin(pitch);

        const depth =
            y * Math.sin(pitch) +
            rotatedZ * Math.cos(pitch);

        return {
            x: centerX + rotatedX * radius,
            y: centerY - rotatedY * radius,
            z: depth
        };

    }

    // Draw a fading trail behind the moving point

    const segments = 65;

    for (let i = 0; i < segments; i++) {

        const t1 =
            connectionProgress -
            trailLength * (1 - i / segments);

        const t2 =
            connectionProgress -
            trailLength * (1 - (i + 1) / segments);

        if (t1 < 0 || t2 < 0) continue;

        const p1 = interpolate(t1);
        const p2 = interpolate(t2);

        // Hide segments behind the globe

        if (p1.z <= 0 || p2.z <= 0) continue;

        const opacity = Math.pow(
            (i + 1) / segments,
            1.8
        ) * 0.75;

        ctx.beginPath();

        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);

        ctx.strokeStyle =
            `rgba(
                ${connectionColor.r},
                ${connectionColor.g},
                ${connectionColor.b},
                ${opacity}
            )`;

        ctx.lineWidth = 1.8;

        ctx.lineCap = "round";

        ctx.stroke();

    }

    // Moving luminous point

    const head = interpolate(connectionProgress);

    if (head.z > 0) {

        const glow = ctx.createRadialGradient(
            head.x,
            head.y,
            0,
            head.x,
            head.y,
            16
        );

        glow.addColorStop(
            0,
            "rgba(0,91,170,0.35)"
        );

        glow.addColorStop(
            1,
            "rgba(0,91,170,0)"
        );

        ctx.beginPath();

        ctx.arc(
            head.x,
            head.y,
            16,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = glow;
        ctx.fill();

        // Bright central point

        ctx.beginPath();

        ctx.arc(
            head.x,
            head.y,
            3.5,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = "#005BAA";
        ctx.fill();

    }

}

    /* =====================================
       POSITION SECTION LABELS
    ===================================== */

    function updateLabels(centerX, centerY, radius) {

        sections.forEach((section, index) => {

            const point = projectPoint(
                section.lat,
                section.lon,
                radius
            );

            const button = buttons[index];

            const visible = point.z > 0.08;

            button.hidden = !visible;

            if (!visible) return;

            const x = centerX + point.x;
            const y = centerY - point.y;

            button.style.left = x + "px";
            button.style.top = y + "px";

            // Navigation marker

            ctx.beginPath();

            ctx.arc(
                x,
                y,
                3,
                0,
                Math.PI * 2
            );

            ctx.fillStyle = "#477d9f";
            ctx.fill();

        });

    }

    /* =====================================
       ANIMATION LOOP
    ===================================== */

    function animate(time) {

        const deltaTime = Math.min(
            time - lastFrame || 16,
            50
        );

        lastFrame = time;

        if (
            !dragging &&
            time > resumeTime &&
            !reducedMotion.matches
        ) {

            yaw += deltaTime * rotationSpeed;

        }

        ctx.clearRect(
            0,
            0,
            width,
            height
        );

        const centerX = width / 2;
        const centerY = height / 2;

        const radius = Math.min(
            width * 0.35,
            height * 0.43,
            210
        );

        // Limit drawing to sphere boundary

        ctx.save();

        ctx.beginPath();

        ctx.arc(
            centerX,
            centerY,
            radius,
            0,
            Math.PI * 2
        );

        ctx.clip();

        drawGrid(
            centerX,
            centerY,
            radius
        );

        ctx.restore();

        drawSphereOutline(
            centerX,
            centerY,
            radius
        );

        // Animated connection between sections

        drawConnection(
            centerX,
            centerY,
            radius,
            deltaTime
        );

        // Navigation labels

        updateLabels(
            centerX,
            centerY,
            radius
        );

        requestAnimationFrame(animate);

    }

    /* =====================================
       MANUAL ROTATION
    ===================================== */

    stage.addEventListener("pointerdown", event => {

        if (event.target.closest(".globe-label")) {
            return;
        }

        dragging = true;

        previousX = event.clientX;
        previousY = event.clientY;

        stage.setPointerCapture(event.pointerId);

    });

    stage.addEventListener("pointermove", event => {

        if (!dragging) return;

        const deltaX = event.clientX - previousX;
        const deltaY = event.clientY - previousY;

        yaw += deltaX * dragSensitivity;

        pitch += deltaY * 0.007;

        // Limit vertical rotation

        pitch = Math.max(
            -1.2,
            Math.min(1.2, pitch)
        );

        previousX = event.clientX;
        previousY = event.clientY;

    });

    /* =====================================
       RESUME AUTOMATIC ROTATION
    ===================================== */

    function stopDragging() {

        dragging = false;

        // Resume after 1.8 seconds

        resumeTime = performance.now() + 1800;

    }

    stage.addEventListener(
        "pointerup",
        stopDragging
    );

    stage.addEventListener(
        "pointercancel",
        stopDragging
    );

    stage.addEventListener(
        "lostpointercapture",
        stopDragging
    );

    /* =====================================
       INITIALIZATION
    ===================================== */

    if (window.ResizeObserver) {

        const observer = new ResizeObserver(
            resizeCanvas
        );

        observer.observe(stage);

    } else {

        window.addEventListener(
            "resize",
            resizeCanvas
        );

    }

    resizeCanvas();

    requestAnimationFrame(animate);

})();

/* =====================================================
   INTERACTIVE CHAMBER PROFILE VIEWER
===================================================== */

document.addEventListener("DOMContentLoaded", () => {

    const profileButton = document.getElementById("chamberProfileButton");
    const profileMenu = document.getElementById("chamberProfileMenu");

    if (!profileButton || !profileMenu) return;

    const screenProfile = document.getElementById("chamberScreenProfile");
    const screenSetpoint = document.getElementById("chamberSetpoint");

    const selectedTitle = document.getElementById("chamberSelectedTitle");
    const selectedDescription = document.getElementById("chamberSelectedDescription");

    const stepsBody = document.getElementById("chamberStepsBody");
    const stepCount = document.getElementById("chamberStepCount");

    const profileStatus = document.getElementById("chamberProfileStatus");
    const profileDetails = document.getElementById("chamberProfileDetails");

    /* =====================================================
       PROFILE DATA
    ===================================================== */

    const chamberProfiles = {

        "40": {

            title: "Chamber Profile 40°C",

            description:
                "Environmental chamber profile with programmed temperature, humidity, and controller states.",

            steps: [

                ["Step 1", "00:30:00", "21°C", "0%", "ON", "OFF", "OFF"],
                ["Step 2", "00:45:00", "40°C", "0%", "ON", "OFF", "OFF"],
                ["Step 3", "00:45:00", "40°C", "60%", "ON", "ON", "OFF"],
                ["Step 4", "999:59:59", "40°C", "60%", "ON", "ON", "OFF"],
                ["Step 5", "01:30:00", "21°C", "40%", "ON", "ON", "OFF"],
                ["Step 6", "00:30:00", "21°C", "0%", "ON", "OFF", "OFF"]

            ]

        },

        "35": {

            title: "Chamber Profile 35°C",

            description:
                "Environmental chamber profile with programmed temperature, humidity, and controller states.",

            steps: [

                ["Step 1", "00:30:00", "21°C", "0%", "ON", "OFF", "OFF"],
                ["Step 2", "01:00:00", "35°C", "0%", "ON", "OFF", "OFF"],
                ["Step 3", "01:00:00", "35°C", "60%", "ON", "ON", "OFF"],
                ["Step 4", "999:59:59", "35°C", "60%", "ON", "ON", "OFF"],
                ["Step 5", "01:00:00", "30°C", "10%", "ON", "OFF", "OFF"],
                ["Step 6", "00:40:00", "21°C", "10%", "ON", "OFF", "OFF"]

            ]

        },

        "5": {

            title: "Chamber Profile 5°C",

            description:
                "Low-temperature environmental chamber profile with air purge enabled during 5°C steps.",

            steps: [

                ["Step 1", "00:30:00", "21°C", "0%", "ON", "OFF", "OFF"],
                ["Step 2", "00:15:00", "21°C", "0%", "ON", "OFF", "OFF"],
                ["Step 3", "00:45:00", "5°C", "0%", "ON", "OFF", "ON"],
                ["Step 4", "999:59:59", "5°C", "0%", "ON", "OFF", "ON"],
                ["Step 5", "00:40:00", "21°C", "0%", "ON", "OFF", "OFF"]

            ]

        }

    };

    /* =====================================================
       OPEN / CLOSE PROFILE MENU
    ===================================================== */

    function setMenuOpen(open) {

        profileMenu.hidden = !open;

        profileButton.setAttribute(
            "aria-expanded",
            String(open)
        );

    }

    profileButton.addEventListener("click", () => {

        setMenuOpen(profileMenu.hidden);

    });

    /* =====================================================
       SELECT PROFILE
    ===================================================== */

    function selectChamberProfile(profileKey) {

        const profile = chamberProfiles[profileKey];

        if (!profile) return;

        /* UPDATE CONTROLLER SCREEN */

        screenProfile.textContent = `${profileKey}°C Profile`;

        screenSetpoint.textContent = `${profileKey}°C`;

        /* UPDATE INFORMATION */

        selectedTitle.textContent = profile.title;

        selectedDescription.textContent = profile.description;

        stepCount.textContent =
            `${profile.steps.length} Programmed Steps`;

        /* CLEAR PREVIOUS STEPS */

        stepsBody.replaceChildren();

        /* GENERATE STEP ROWS */

        profile.steps.forEach((step, index) => {

            const row = document.createElement("tr");

            row.style.animationDelay = `${index * 55}ms`;

            step.forEach((value, columnIndex) => {

                const cell = document.createElement("td");

                if (columnIndex === 4 || columnIndex === 5 || columnIndex === 6) {

                    const badge = document.createElement("span");

                    badge.className =
                        `chamber-state ${value.toLowerCase()}`;

                    badge.textContent = value;

                    cell.appendChild(badge);

                } else {

                    cell.textContent = value;

                }

                row.appendChild(cell);

            });

            stepsBody.appendChild(row);

        });

        /* UPDATE STATUS */

        profileStatus.textContent =
            `${profile.title} · Profile data loaded`;

        profileDetails.classList.add("loaded");

        /* HIGHLIGHT SELECTED OPTION */

        profileMenu.querySelectorAll("button").forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.chamberProfile === profileKey
            );

        });

        /* CLOSE MENU */

        setMenuOpen(false);

    }

    /* =====================================================
       PROFILE BUTTON EVENTS
    ===================================================== */

    profileMenu.querySelectorAll("button").forEach(button => {

        button.addEventListener("click", () => {

            const profileKey = button.dataset.chamberProfile;

            selectChamberProfile(profileKey);

        });

    });

    /* =====================================================
       CLOSE MENU WHEN CLICKING OUTSIDE
    ===================================================== */

    document.addEventListener("click", event => {

        if (
            !profileButton.contains(event.target) &&
            !profileMenu.contains(event.target)
        ) {

            setMenuOpen(false);

        }

    });

    /* =====================================================
       KEYBOARD SUPPORT
    ===================================================== */

    document.addEventListener("keydown", event => {

        if (event.key === "Escape" && !profileMenu.hidden) {

            setMenuOpen(false);

            profileButton.focus();

        }

    });

});