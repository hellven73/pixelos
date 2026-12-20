import {describe,it,expect} from "vitest";import {validGXBookmarks,mergeGXBookmarks,withGXBookmarks} from "../src/core/gxBookmarks";
describe("GX bookmark transfers",()=>{
 it("validates, normalizes and merges HTTPS bookmarks",()=>{expect(mergeGXBookmarks(["https://example.com","javascript:alert(1)"],["https://example.com/","https://example.org","https://user:pass@example.org","http://example.org"])).toEqual(["https://example.com/","https://example.org/"]);});
 it("replaces only bookmarks in an existing backup",()=>{const payload={bookmarks:["https://old.example/"],notes:[{title:"Private"}],settings:{theme:"oled"}};expect(withGXBookmarks(payload,["https://example.com"])).toEqual({...payload,bookmarks:["https://example.com/"]});expect(payload.bookmarks).toEqual(["https://old.example/"]);expect(()=>withGXBookmarks({},[])).toThrow();});
});
