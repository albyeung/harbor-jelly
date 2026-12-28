import fs from 'fs'
const F={
SIGN_GRADE:'Cause tested: 49 lines signed in otherwise equal ports.',
SIGN_TEXT:'When I signed a line in matched ports, all 10 with a card under 100% clearly raised takings. From 100 to 115% it went either way: 9 of 15 gained and 5 lost. Over 115%, 18 of 24 clearly lost, with a middle result of −38%.',
LADDER_TITLE:'The second speed ladder repays very slowly at first',
LADDER_GRADE:'Direct returns tested in 12 ports at four hours. Later benefits not tested.',
LADDER_TEXT:'<p>The fifth speed step costs about $3,500 and the sixth $150,000. At four hours of play the sixth step of both speeds, $300,000 in all, raised takings by 1.3% ± 1.4%, which would take about 170 hours to repay. The first trailer and spreader step, $350,000, added 5% ± 4%, about 130 hours. A berth with a crane, three tractors and a new line cost $119,000 and repaid in about 3 hours.</p><p>These later steps are meant for a fuller port, so slow returns here are partly by design. The point to check is that the advice sends players to them this early: a trailer was among its suggestions in 9 of the 13 ports that could buy one.</p>',
ROI:`<p>I gave a port one thing for free, left an identical port alone, and compared what each took in. These are direct returns while nobody plays on.</p>
<div class="fig"><h4>One thing added by itself</h4><p>Change in takings over 50 minutes, with 95% range, across saved ports from 30 minutes to 4 hours of play. Permits were waived.</p><div class="wide" id="ups"></div></div>
<p>Most single steps make no clear difference, as you would expect in a chain where only the slowest link counts. A ship of your own went both ways: of 6 ports, 3 clearly gained and 2 clearly lost, even with the ship for free. Room at the berths probably decides it, but I did not test that by itself.</p>
<h3>Room and work have to come together</h3>
<div class="scroll"><table class="plain"><thead><tr><th>Added at four hours of play</th><th>Price</th><th>Change in takings over 90 min</th><th>Repaid after, roughly</th></tr></thead><tbody>
<tr><th>A berth alone</th><td>$61,000</td><td>−4% ± 1%</td><td>Never, by itself</td></tr>
<tr><th>The best line alone</th><td>Free</td><td>−5% ± 18%</td><td>–</td></tr>
<tr><th>A berth and the best line</th><td>$61,000</td><td>+9% ± 13%</td><td>4 h</td></tr>
<tr><th>Those, a crane and three tractors</th><td>$119,000</td><td>+22% ± 12%</td><td>3 h</td></tr>
<tr><th>Three goods yard steps</th><td>$47,000</td><td>+7% ± 3%</td><td>8 h</td></tr>
<tr><th>One town step</th><td>$5,000</td><td>+0.9%</td><td>9 h</td></tr>
<tr><th>Naval base, repair dock or shipyard</th><td>$43,000 to $61,000</td><td>+4 to 6%, ± 2 to 4%</td><td>5 to 9 h</td></tr>
<tr><th>Trailer and spreader</th><td>$350,000</td><td>+5% ± 4%</td><td>130 h</td></tr>
<tr><th>One step of both speeds</th><td>$300,000</td><td>+1.3% ± 1.4%</td><td>170 h</td></tr>
</tbody></table></div>
<p>10 to 12 ports each; 5 for the other yards, over 50 minutes. Repayment is price divided by average gain, so where the range is wide it is only a rough guide. These short trials cannot tell what a step makes possible later: a berth alone is a loss for 90 minutes and yet the way to the best return in the table.</p>
<h3>The card is a good guide to signing a line</h3>
<div class="fig"><h4>What the card said, and what signing did</h4><p>49 lines signed in matched ports, over 50 or 90 minutes. Anything above the middle line earned more than leaving it unsigned.</p><div class="wide" id="signs"></div></div>
<h3>Is the advice right?</h3>
<p>In 9 saved ports of the advice follower, the step it named was the best single step in 2. Mostly the differences were too small to matter. The exception was at 30 minutes, when a free second berth was the best addition in all three ports, clearly so in two, and the advice pointed at faster cranes or tractors. The port could not have bought it, for want of permits, but the advice does not say that permits are what to work towards.</p>`,
LABELS:{berth:'Berth',dispatch:'Dispatch radio',tug:'Tug step',craneSpeed:'Crane speed',yardCrane:'Yard crane step',yardBlock:'Yard block',carrierSpeed:'Tractor speed',trailer:'Trailer',truckSpeed:'Truck speed',stackHeight:'Stack height',gate:'Gate lane',truckLoad:'Truck load',carrier:'Tractor',dredge:'Dredging','found navy':'Naval base','found repair':'Repair dock','found shipyard':'Shipyard','found ferry':'Ferry terminal','own feeder':'Own Feeder ship','own panamax':'Own Panamax ship'}}
fs.writeFileSync(new URL('fill.json',import.meta.url),JSON.stringify(F))
