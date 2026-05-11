-- CreateTable
CREATE TABLE "stocks" (
    "code" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "sector" TEXT NOT NULL,
    "sectorCode" TEXT,
    "list_date" DATETIME NOT NULL,
    "total_shares" REAL NOT NULL,
    "float_shares" REAL NOT NULL
);

-- CreateTable
CREATE TABLE "quotes" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "stock_code" TEXT NOT NULL,
    "price" REAL NOT NULL,
    "change" REAL NOT NULL,
    "change_percent" REAL NOT NULL,
    "volume" BIGINT NOT NULL,
    "amount" BIGINT NOT NULL,
    "high" REAL NOT NULL,
    "low" REAL NOT NULL,
    "open" REAL NOT NULL,
    "pre_close" REAL NOT NULL,
    "turnover" REAL NOT NULL,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "quotes_stock_code_fkey" FOREIGN KEY ("stock_code") REFERENCES "stocks" ("code") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "kline_data" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "stock_code" TEXT NOT NULL,
    "trade_date" DATETIME NOT NULL,
    "open" REAL NOT NULL,
    "high" REAL NOT NULL,
    "low" REAL NOT NULL,
    "close" REAL NOT NULL,
    "volume" BIGINT NOT NULL,
    "amount" BIGINT NOT NULL,
    "period" TEXT NOT NULL,
    CONSTRAINT "kline_data_stock_code_fkey" FOREIGN KEY ("stock_code") REFERENCES "stocks" ("code") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "financial_data" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "stock_code" TEXT NOT NULL,
    "report_date" DATETIME NOT NULL,
    "revenue" REAL NOT NULL,
    "net_profit" REAL NOT NULL,
    "roe" REAL NOT NULL,
    "pe" REAL NOT NULL,
    "pb" REAL NOT NULL,
    "gross_margin" REAL NOT NULL,
    "net_margin" REAL NOT NULL,
    "debt_ratio" REAL NOT NULL,
    "revenue_growth" REAL NOT NULL,
    "profit_growth" REAL NOT NULL,
    CONSTRAINT "financial_data_stock_code_fkey" FOREIGN KEY ("stock_code") REFERENCES "stocks" ("code") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "news" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "source" TEXT NOT NULL,
    "publish_time" DATETIME NOT NULL,
    "url" TEXT,
    "stock_code" TEXT,
    CONSTRAINT "news_stock_code_fkey" FOREIGN KEY ("stock_code") REFERENCES "stocks" ("code") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "technical_indicators" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "stock_code" TEXT NOT NULL,
    "trade_date" DATETIME NOT NULL,
    "ma5" REAL NOT NULL,
    "ma10" REAL NOT NULL,
    "ma20" REAL NOT NULL,
    "ma60" REAL NOT NULL,
    "macd" REAL NOT NULL,
    "macd_signal" REAL NOT NULL,
    "macd_hist" REAL NOT NULL,
    "kdj_k" REAL NOT NULL,
    "kdj_d" REAL NOT NULL,
    "kdj_j" REAL NOT NULL,
    "rsi" REAL NOT NULL,
    "boll_upper" REAL NOT NULL,
    "boll_mid" REAL NOT NULL,
    "boll_lower" REAL NOT NULL,
    CONSTRAINT "technical_indicators_stock_code_fkey" FOREIGN KEY ("stock_code") REFERENCES "stocks" ("code") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "sectors" (
    "code" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "change_percent" REAL NOT NULL
);

-- CreateIndex
CREATE INDEX "quotes_stock_code_timestamp_idx" ON "quotes"("stock_code", "timestamp");

-- CreateIndex
CREATE UNIQUE INDEX "kline_data_stock_code_trade_date_period_key" ON "kline_data"("stock_code", "trade_date", "period");

-- CreateIndex
CREATE UNIQUE INDEX "financial_data_stock_code_report_date_key" ON "financial_data"("stock_code", "report_date");

-- CreateIndex
CREATE INDEX "news_publish_time_idx" ON "news"("publish_time");

-- CreateIndex
CREATE UNIQUE INDEX "technical_indicators_stock_code_trade_date_key" ON "technical_indicators"("stock_code", "trade_date");
