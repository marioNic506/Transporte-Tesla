import { describe, expect, it } from "vitest";
import { toCsv } from "../../src/lib/csv";

describe("toCsv", () => {
  it("quotes delimiters, newlines and quotes and writes empty cells for null values", () => {
    expect(toCsv(["Nombre", "Nota", "Vacío"], [["Ana, María", 'dijo "hola"\nlisto', null]]))
      .toBe('"Nombre","Nota","Vacío"\r\n"Ana, María","dijo ""hola""\nlisto",""');
  });

  it("neutralizes spreadsheet formulas in string values without changing numbers", () => {
    expect(toCsv(["Texto", "Número"], [["=SUM(A1:A2)", -12]]))
      .toBe('"Texto","Número"\r\n"\'=SUM(A1:A2)","-12"');
  });
});
