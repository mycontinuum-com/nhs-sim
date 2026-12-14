import test from "node:test";
import assert from "node:assert/strict";
import stack from "../deploy/stack.json" with { type: "json" };

test("every host health alarm routes ALARM and OK to the production topic pair", () => {
  const parameters: Record<string, { Default?: string }> = stack.Parameters;
  const alarmIds = Object.entries(stack.Resources)
    .filter(([, resource]) => resource.Type === "AWS::CloudWatch::Alarm")
    .map(([id]) => id).sort();
  assert.deepEqual(alarmIds, ["DiskAlarm", "HostAlarm", "MemoryAlarm"]);
  for (const id of ["DiskAlarm", "HostAlarm", "MemoryAlarm"] as const) {
    const alarm: {
      AlarmActions: { Ref: string }[];
      OKActions: { Ref: string }[];
      ActionsEnabled?: boolean;
    } = stack.Resources[id].Properties;
    assert.notEqual(alarm.ActionsEnabled, false);
    assert.deepEqual(alarm.AlarmActions.map(({ Ref }) => parameters[Ref]?.Default), [
      "arn:aws:sns:eu-west-2:797629229500:Prod_CloudWatch_CriticalEndpoints_Alarms",
    ]);
    assert.deepEqual(alarm.OKActions.map(({ Ref }) => parameters[Ref]?.Default), [
      "arn:aws:sns:eu-west-2:797629229500:Prod_CloudWatch_OnCall_Recovery",
    ]);
  }
});
