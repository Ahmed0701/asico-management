import { describe, expect, it } from "vitest"
import { buildTodosQueryParams } from "./todos.api"
import { todosListParamsFromSearch } from "./todos.queries"

describe("buildTodosQueryParams", () => {
  it("asks for the open list without a sort (the soonest due first)", () => {
    expect(buildTodosQueryParams({ page: 1, limit: 20, done: false })).toEqual({
      page: 1,
      limit: 20,
      done: "false",
    })
  })

  it("asks for the done list, most recently done first, with the filters", () => {
    expect(
      buildTodosQueryParams({
        page: 2,
        limit: 50,
        done: true,
        search: "cable",
        villaId: "v1",
        priority: "HIGH",
      }),
    ).toEqual({
      page: 2,
      limit: 50,
      done: "true",
      search: "cable",
      villaId: "v1",
      priority: "HIGH",
      sort: "doneAt:desc",
    })
  })

  it("keeps a sort the user picked, and asks for the overdue ones", () => {
    expect(
      buildTodosQueryParams({
        page: 1,
        limit: 20,
        done: false,
        sort: "priority:desc",
        overdue: true,
      }),
    ).toEqual({
      page: 1,
      limit: 20,
      done: "false",
      sort: "priority:desc",
      overdue: "true",
    })
  })
})

describe("todosListParamsFromSearch", () => {
  it("reads the filters from the URL and drops what is not valid", () => {
    const params = todosListParamsFromSearch(
      new URLSearchParams(
        "sort=bogus&priority=URGENT&villaId=v1&overdue=true&search=x",
      ),
      false,
    )
    expect(params).toMatchObject({
      sort: undefined,
      priority: undefined,
      villaId: "v1",
      overdue: true,
      search: "x",
      done: false,
    })
  })

  it("never asks the done list for the overdue ones", () => {
    const params = todosListParamsFromSearch(
      new URLSearchParams("overdue=true&sort=doneAt:asc&priority=LOW"),
      true,
    )
    expect(params).toMatchObject({
      overdue: undefined,
      sort: "doneAt:asc",
      priority: "LOW",
      done: true,
    })
  })
})
