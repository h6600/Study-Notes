Notes are prepared by Harshal Dhake

```text
12. TIME SERIES AND FORECASTING
│   │
│   ├── Time Series Fundamentals
│   ├── Trend and Seasonality
│   ├── Stationarity
│   ├── Autocorrelation
│   ├── ARIMA
│   ├── SARIMA
│   ├── Exponential Smoothing
│   ├── Prophet
│   ├── LSTM Forecasting
│   └── Time Series Evaluation
│
```

## Forecasting Workflow

A time series is a sequence of measurements indexed by timestamps. Forecasting uses information available at a forecast origin to predict a future horizon. Define the timestamp convention, frequency, horizon, update cadence, and cost of under- versus over-forecasting before choosing a model. Baselines such as last value, moving average, and seasonal-naive forecast are essential comparisons.

### Time Series Fundamentals

Time series can be regularly or irregularly sampled, univariate or multivariate. Inspect missing timestamps, duplicates, outliers, time zones, and whether values are observed only after a reporting delay. Resampling and imputation make assumptions; never fill a missing future target using information that would not be available at prediction time. External features (holidays, prices, weather) must be aligned by their actual availability timestamp, not merely their event date.

### Trend and Seasonality

**Trend** is a persistent long-run change; **seasonality** is a recurring pattern with a known period (daily, weekly, yearly). A **cycle** is a longer fluctuation without a fixed period. Decomposition often represents a series as trend + seasonal + residual (additive) or trend × seasonality × residual (multiplicative). Multiplicative seasonality is inappropriate when values can be zero/negative without transformation. Calendar effects, holidays, and changing seasonal amplitude may need explicit features.

### Stationarity

A weakly stationary process has roughly constant mean and variance over time and autocovariance dependent on lag rather than absolute time. Many ARMA-style models assume stationarity. Differencing \(y_t-y_{t-1}\), seasonal differencing \(y_t-y_{t-s}\), or detrending can help, but excessive differencing destroys useful structure. Unit-root tests (such as ADF) are evidence, not definitive proof; visual inspection and domain knowledge also matter. Fit transformations using the training period and invert them correctly for forecasts.

### Autocorrelation

Autocorrelation at lag \(k\) measures linear association between \(y_t\) and \(y_{t-k}\). The ACF shows correlations across lags; the PACF estimates association after accounting for shorter lags. These plots help diagnose dependence and suggest AR/MA structure, but do not prove a causal relationship or guarantee a model order. Residual autocorrelation indicates remaining predictable structure or a misspecified model.

### ARIMA

ARIMA(\(p,d,q\)) combines autoregression (past differenced values, order \(p\)), differencing (\(d\)) to address nonstationarity, and moving-average terms (\(q\)) over prior forecast errors. It is a useful univariate baseline when serial dynamics are reasonably stable. Choose orders with temporal validation and residual checks, not only an information criterion. ARIMA forecasts can be poor under structural breaks, nonlinearities, or changing variance.

### SARIMA

SARIMA(\(p,d,q\))(\(P,D,Q\))\(_s\) adds seasonal AR, differencing, and MA terms with period \(s\). It models repeating dependence (for example, weekly patterns in daily demand). Seasonal periods and multiple simultaneous seasonalities require care; a single seasonal period may not capture daily plus yearly behavior. A seasonal-naive baseline (\(\hat y_t=y_{t-s}\)) reveals whether seasonal complexity adds value.

### Exponential Smoothing

Exponential smoothing updates a level using a weighted average that gives larger weights to recent observations. Holt's method adds a trend; Holt-Winters adds seasonality (additive or multiplicative). It is simple, interpretable, and often competitive for stable local patterns. It is not identical to “just use the latest point”; smoothing parameters determine adaptation. Multiplicative seasonality needs positive values.

### Prophet

Prophet is a decomposable forecasting approach representing trend, seasonal components, and holiday effects, with configurable changepoints. It can be convenient for business series with calendar patterns and missing observations, but defaults are not universally suitable and it does not automatically understand domain events. Supply only regressors available at prediction time, tune changepoint/seasonality settings on rolling validation, and compare to simple baselines.

### LSTM Forecasting

Long short-term memory (LSTM) networks process sequences with gated hidden/cell states and can learn nonlinear dependencies. Prepare sliding windows without crossing split boundaries, scale features using training data only, and define whether the model predicts one step recursively or all horizons directly. Neural models need sufficient representative data and careful tuning; they are not automatically superior to statistical methods. Keep an untouched future period and compare horizon-by-horizon.

### Time Series Evaluation

Use chronological splits. **Rolling-origin evaluation** repeatedly trains on data up to a date and evaluates the next block, matching repeated production forecasts. A gap/embargo may be required when labels overlap in time. For a forecast horizon \(h\), evaluate the same \(h\) used operationally.

- MAE \(=\frac1n\sum|y-\hat y|\) is easy to interpret in original units.
- RMSE \(=\sqrt{\frac1n\sum(y-\hat y)^2}\) emphasizes large misses.
- MAPE \(=\frac{100}{n}\sum|(y-\hat y)/y|\) is undefined at zero and unstable near zero.
- sMAPE modifies the denominator but still has edge cases and competing definitions.
- MASE scales errors against a training-set naive (or seasonal-naive) error, enabling scale-aware comparison when the denominator is nonzero.

Report metrics per horizon and segment, compare with naive baselines, and inspect residuals, bias, and prediction-interval coverage. Prediction intervals are not automatically calibrated. Avoid random shuffling, future-derived features, and repeated test-set tuning. Monitor error and data freshness after deployment; retraining should follow a validated process.

**Worked split example:**

```python
# Preserve time order; choose the cutoff based on the deployment simulation.
cutoff = int(len(values) * 0.8)
train, test = values[:cutoff], values[cutoff:]
season = 7  # e.g. weekly pattern for daily data
baseline = train[-season:]  # repeat seasonal values for illustration
forecast = [baseline[i % season] for i in range(len(test))]
```

In practice, ensure the seasonal period matches the data frequency and evaluate multiple rolling cutoffs rather than relying on one split.

## Topic-by-Topic Interview Notes

### Time Series Fundamentals

**Definition:** A time series is a sequence of values indexed by time, often with order-dependent structure.<br>
**Why it matters:** Temporal ordering controls which information is available at prediction time and how train/validation splits must be formed.<br>
**Interview answer:** “I define frequency, timestamp semantics, prediction horizon, and feature availability first; then I compare models with a chronological naive baseline.”<br>
**Example:** For daily demand, a forecast made after Monday's close may use Monday's observed demand but cannot use Tuesday's final weather reading unless it was forecast and available then.<br>
**Pitfall:** Duplicated timestamps, daylight-saving changes, delayed reporting, and irregular sampling can silently invalidate lag features.<br>

### Trend and Seasonality

**Definition:** Trend is long-term direction; seasonality is a pattern recurring at a known interval.<br>
**Why it matters:** Trend/seasonality inform decomposition, feature design, and selection of seasonal baselines or models.<br>
**Interview answer:** “I distinguish fixed-period seasonality from longer cycles and inspect whether seasonal amplitude is additive or multiplicative.”<br>
**Worked example:** If weekday demand is predictably higher than weekend demand, the weekly seasonal naive predicts today from the value seven days ago.<br>
**Pitfall:** A holiday spike is a calendar effect, not necessarily regular seasonality; patterns can change after policy or product shifts.<br>

### Stationarity

**Definition:** A weakly stationary series has stable mean/variance and lag-dependent autocovariance over time.<br>
**Why it matters:** ARMA-family assumptions and parameter interpretations often rely on stationarity.<br>
**Interview answer:** “I check plots and domain context, then consider differencing or transformations; a statistical test informs but does not settle the modeling decision.”<br>
**Worked example:** A level series \(y_t\) can be transformed to first differences \(\Delta y_t=y_t-y_{t-1}\), removing a linear stochastic trend in some cases.<br>
**Pitfall:** Over-differencing adds noise and loses long-run information; never use future observations to estimate preprocessing transformations.<br>

### Autocorrelation

**Definition:** Autocorrelation measures linear dependence between a series and lagged copies of itself.<br>
**Why it matters:** It helps reveal persistence, seasonal lags, and structure left in model residuals.<br>
**Interview answer:** “I inspect ACF and PACF as diagnostics for lag dependence, not as proof of causality or a final order-selection rule.”<br>
**Worked example:** A strong ACF spike at lag 7 in daily data may indicate weekly repetition.<br>
**Pitfall:** Trend can create apparently high autocorrelation; inspect stationarity and account for multiple-testing/uncertainty in long lag plots.<br>

### ARIMA

**Definition:** ARIMA(\(p,d,q\)) models autoregressive lags, \(d\) differences, and moving-average error lags.<br>
**Why it matters:** It is an interpretable classical baseline for univariate series with stable linear dependence.<br>
**Interview answer:** “I difference as needed, select orders on rolling validation, and check residual autocorrelation and forecast performance against naive baselines.”<br>
**Example:** ARIMA(1,1,1) uses one lag of the differenced series and one lag of prior forecast error after first differencing.<br>
**Pitfall:** Differencing/undifferencing must be handled correctly; an information criterion alone does not ensure operationally useful forecasts.<br>

### SARIMA

**Definition:** SARIMA extends ARIMA with seasonal AR, differencing, and MA orders at period \(s\).<br>
**Why it matters:** It explicitly represents recurring temporal dependence such as weekly or annual patterns.<br>
**Interview answer:** “The seasonal order describes dependence at multiples of period \(s\); I verify that the chosen period matches sampling frequency and compare seasonal-naive performance.”<br>
**Example:** For daily observations with a weekly cycle, \(s=7\) is a candidate seasonal period.<br>
**Pitfall:** Multiple seasonalities, holidays, or changing seasonal shape may not fit one SARIMA period; many seasonal parameters overfit short histories.<br>

### Exponential Smoothing

**Definition:** Exponential smoothing recursively updates level and optionally trend/seasonal components, weighting recent observations more heavily.<br>
**Why it matters:** It is efficient and often provides strong forecasts for local level/trend/seasonal patterns.<br>
**Interview answer:** “Simple, Holt, and Holt-Winters variants add level, trend, and seasonality progressively; I choose additive versus multiplicative seasonality based on data behavior.”<br>
**Worked example:** With smoothing factor \(\alpha=0.3\), new level is \(0.3y_t+0.7\ell_{t-1}\).<br>
**Pitfall:** Multiplicative components require positive values; smooth forecasts can lag abrupt structural changes.<br>

### Prophet

**Definition:** Prophet is a forecasting model that decomposes a series into trend, seasonality, holidays, and optional regressors.<br>
**Why it matters:** It offers practical calendar modeling for business series with trend changes and seasonal effects.<br>
**Interview answer:** “I treat Prophet as one candidate, specify relevant holidays/regressors, and validate changepoint and seasonality behavior on rolling time splits.”<br>
**Example:** Weekly and yearly seasonality plus a known holiday indicator may explain retail demand patterns.<br>
**Pitfall:** Defaults can be inappropriate; regressors must be known in advance at forecast time, and adding a holiday does not explain an unknown event.<br>

### LSTM Forecasting

**Definition:** An LSTM forecasting model maps input sequences through gated recurrent states to one or more future values.<br>
**Why it matters:** It can model nonlinear temporal interactions when enough representative data and suitable features exist.<br>
**Interview answer:** “I define windows, forecast horizon, and direct versus recursive outputs explicitly, fit scaling on training history, and compare with statistical baselines.”<br>
**Example:** Use the previous 28 daily values to predict the next seven days in one multi-output head.<br>
**Pitfall:** Random window splits leak overlapping target periods; neural complexity and recursive error accumulation can make it worse than a seasonal naive model.<br>

### Time Series Evaluation

**Definition:** Time-series evaluation tests forecasts on later time periods using chronological or rolling-origin splits.<br>
**Why it matters:** It simulates deployment and avoids training on future observations.<br>
**Interview answer:** “I report horizon-specific error and compare against last-value and seasonal-naive forecasts, using rolling cutoffs that reflect retraining cadence.”<br>
**Worked example:** For forecasts of 1–7 days ahead, calculate MAE separately at each horizon rather than blending all errors.<br>
**Pitfall:** MAPE fails near zero; overlapping targets may require a gap; repeated tuning on the final future holdout makes it no longer a test set.<br>