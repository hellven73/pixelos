import {describe,it,expect} from "vitest";
import {validateWebResults} from "../src/core/gxSearch";
describe("PixelSearch results",()=>{
  it("only accepts valid HTTPS results with plain text fields",()=>{
    expect(validateWebResults({results:[{title:"Good",url:"https://example.com",description:"Description"},{title:"Bad",url:"javascript:alert(1)",description:"No"}]})).toEqual([{title:"Good",url:"https://example.com/",description:"Description"}]);
  });
});
