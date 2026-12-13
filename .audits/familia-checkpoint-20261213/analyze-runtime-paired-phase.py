from pathlib import Path
from collections import defaultdict
import json
import statistics

directory = Path(__file__).with_name('runtime-paired-phase-49065220390')
rows = json.loads(directory.joinpath('correto.json').read_text())
assert len(rows) == 8
images = {
    'baseline': 'sha256:3fbd474bfbe0069c4c5b327f188be70a53507b4852ca2ace9af611c5e0f2a6c5',
    'candidate': 'sha256:0f4cb29cb2f998fb322258e60f592a192f60c1b573adfca7d2d1097f8e043f95',
}
summary = {'run': '49065220390', 'policies': {}}
for policy in ['baseline', 'candidate']:
    group = [row for row in rows if row['policy'] == policy]
    assert len(group) == 4 and {row['sample'] for row in group} == {0, 1, 2, 3}
    stages = defaultdict(list)
    objectives = defaultdict(lambda: defaultdict(list))
    for row in group:
        assert row['image'] == images[policy] and row['phase'] == 'paired' and row['captureDiagnostic'] is False
        assert len(row['verdicts']) == 5 and all(v['passed'] for v in row['verdicts'])
        execution = json.loads(directory.joinpath(f"correto-{row['sample']}-{policy}-execution.json").read_text())
        assert execution['image'] == row['image'] and execution['cpu'] == row['cpu']
        observations = execution['output']['observations']
        assert len(observations) == 5 and all('error' not in o and not o.get('errors') for o in observations)
        stage_sums = defaultdict(float)
        objective_sums = defaultdict(lambda: defaultdict(float))
        for timing in row['timings']:
            stage_sums[timing['stage']] += timing['elapsedMs']
            if timing['stage'] not in ['browser-start', 'browser-close']:
                objective_sums[observations[timing['index']]['id']][timing['stage']] += timing['elapsedMs']
        for stage, elapsed in stage_sums.items():
            stages[stage].append(elapsed)
        for objective, values in objective_sums.items():
            for stage, elapsed in values.items():
                objectives[objective][stage].append(elapsed)
    summary['policies'][policy] = {
        'elapsedMs': [r['elapsedMs'] for r in group],
        'meanElapsedMs': statistics.mean(r['elapsedMs'] for r in group),
        'medianElapsedMs': statistics.median(r['elapsedMs'] for r in group),
        'meanMemoryPeakBytes': statistics.mean(r['memoryPeakBytes'] for r in group),
        'meanCpu': {key: statistics.mean(r['cpu'][key] for r in group) for key in group[0]['cpu']},
        'meanStageSumMs': {stage: round(statistics.mean(values), 2) for stage, values in sorted(stages.items())},
        'meanObjectiveStagesMs': {objective: {stage: round(statistics.mean(values), 2) for stage, values in sorted(stages.items())} for objective, stages in objectives.items()},
    }
summary['elapsedChangePercent'] = (summary['policies']['candidate']['meanElapsedMs'] / summary['policies']['baseline']['meanElapsedMs'] - 1) * 100
summary['pairRatios'] = [next(r['elapsedMs'] for r in rows if r['policy']=='candidate' and r['sample']==i)/next(r['elapsedMs'] for r in rows if r['policy']=='baseline' and r['sample']==i) for i in range(4)]
directory.joinpath('verified-phase-cpu-summary.json').write_text(json.dumps(summary, indent=2) + '\n')
print(json.dumps(summary))
