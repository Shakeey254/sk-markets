import React from 'react';
import ReactDomServer from 'react-dom/server';
import { localize } from '@deriv-com/translations';

const Block = ({ ...props }) => React.createElement('block', props);
const Category = ({ ...props }) => React.createElement('category', props);
const Field = ({ ...props }) => React.createElement('field', props);
const Mutation = ({ ...props }) => React.createElement('mutation', props);
const Next = ({ ...props }) => React.createElement('next', props);
const Shadow = ({ ...props }) => React.createElement('shadow', props);
const Statement = ({ ...props }) => React.createElement('statement', props);
const Value = ({ ...props }) => React.createElement('value', props);
const Xml = ({ ...props }) => React.createElement('xml', props);

const Num = ({ name, num }: any) => (
    <Value name={name}>
        <Shadow type='math_number'>
            <Field name='NUM'>{num}</Field>
        </Shadow>
    </Value>
);
const Txt = ({ name, text = 'abc' }: any) => (
    <Value name={name}>
        <Shadow type='text'>
            <Field name='TEXT'>{text}</Field>
        </Shadow>
    </Value>
);
const Indicator = ({ type }: any) => (
    <Block type={type}>
        <Statement name='STATEMENT'>
            <Block type='input_list' deletable='false' movable='false'>
                <Value name='INPUT_LIST' />
                <Next>
                    <Block type='period' deletable='false' movable='false'>
                        <Num name='PERIOD' num={10} />
                    </Block>
                </Next>
            </Block>
        </Statement>
    </Block>
);

export const ToolboxItems = () =>
    ReactDomServer.renderToStaticMarkup(
        <Xml xmlns='http://www.w3.org/1999/xhtml' id='toolbox'>
            <Category id='trade_parameters' name={localize('Trade parameters')}>
                <Block type='trade_definition'>
                    <Statement name='TRADE_OPTIONS'>
                        <Block type='trade_definition_market' deletable='false' movable='false'>
                            <Field name='MARKET_LIST' />
                            <Field name='SUBMARKET_LIST' />
                            <Field name='SYMBOL_LIST' />
                            <Next>
                                <Block type='trade_definition_tradetype' deletable='false' movable='false'>
                                    <Field name='TRADETYPECAT_LIST' />
                                    <Field name='TRADETYPE_LIST' />
                                    <Next>
                                        <Block type='trade_definition_contracttype' deletable='false' movable='false'>
                                            <Field name='TYPE_LIST' />
                                            <Next>
                                                <Block type='trade_definition_candleinterval' deletable='false' movable='false'>
                                                    <Field name='CANDLEINTERVAL_LIST'>60</Field>
                                                    <Next>
                                                        <Block type='trade_definition_restartbuysell' deletable='false' movable='false'>
                                                            <Field name='TIME_MACHINE_ENABLED'>FALSE</Field>
                                                            <Next>
                                                                <Block type='trade_definition_restartonerror' deletable='false' movable='false'>
                                                                    <Field name='RESTARTONERROR'>TRUE</Field>
                                                                </Block>
                                                            </Next>
                                                        </Block>
                                                    </Next>
                                                </Block>
                                            </Next>
                                        </Block>
                                    </Next>
                                </Block>
                            </Next>
                        </Block>
                    </Statement>
                </Block>
                <Block type='trade_definition_tradeoptions'>
                    <Mutation has_first_barrier='false' has_second_barrier='false' has_prediction='false' />
                    <Field name='DURATIONTYPE_LIST' />
                    <Field name='CURRENCY_LIST'>USD</Field>
                    <Num name='DURATION' num={1} />
                    <Num name='AMOUNT' num={1} />
                    <Field name='AMOUNT_LIMITS' />
                </Block>
                <Block type='trade_definition_multiplier'>
                    <Field name='MULTIPLIERTYPE_LIST' />
                    <Field name='CURRENCY_LIST'>USD</Field>
                    <Num name='AMOUNT' num={1} />
                    <Field name='AMOUNT_LIMITS' />
                </Block>
                <Block type='multiplier_take_profit'><Num name='AMOUNT' num={0} /></Block>
                <Block type='multiplier_stop_loss'><Num name='AMOUNT' num={0} /></Block>
                <Block type='trade_definition_accumulator'>
                    <Field name='GROWTHRATE_LIST' />
                    <Field name='CURRENCY_LIST'>USD</Field>
                    <Num name='AMOUNT' num={1} />
                </Block>
                <Block type='accumulator_take_profit'><Num name='AMOUNT' num={0} /></Block>
            </Category>

            <Category id='purchase_conditions' name={localize('Purchase conditions')}>
                <Block type='before_purchase' />
                <Block type='purchase' />
            </Category>
            <Category id='sell_conditions' name={localize('Sell conditions (optional)')}>
                <Block type='during_purchase' />
                <Block type='sell_at_market' />
            </Category>
            <Category id='trade_results' name={localize('Restart trading conditions')}>
                <Block type='after_purchase' />
                <Block type='trade_again' />
            </Category>

            <Category id='analysis' name={localize('Analysis')}>
                <Category id='indicators' name={localize('Indicators')}>
                    <Indicator type='sma_statement' />
                    <Indicator type='smaa_statement' />
                    <Indicator type='ema_statement' />
                    <Indicator type='emaa_statement' />
                    <Indicator type='rsi_statement' />
                    <Indicator type='rsia_statement' />
                    <Block type='bb_statement'>
                        <Field name='BBRESULT_LIST'>0</Field>
                        <Statement name='STATEMENT'>
                            <Block type='input_list' deletable='false' movable='false'>
                                <Value name='INPUT_LIST' />
                                <Next>
                                    <Block type='period' deletable='false' movable='false'>
                                        <Num name='PERIOD' num={10} />
                                        <Next>
                                            <Block type='std_dev_multiplier_up' deletable='false' movable='false'>
                                                <Num name='UPMULTIPLIER' num={5} />
                                                <Next>
                                                    <Block type='std_dev_multiplier_down'>
                                                        <Num name='DOWNMULTIPLIER' num={5} />
                                                    </Block>
                                                </Next>
                                            </Block>
                                        </Next>
                                    </Block>
                                </Next>
                            </Block>
                        </Statement>
                    </Block>
                    <Block type='bba_statement'>
                        <Field name='BBRESULT_LIST'>0</Field>
                        <Statement name='STATEMENT'>
                            <Block type='input_list' deletable='false' movable='false'>
                                <Value name='INPUT_LIST' />
                                <Next>
                                    <Block type='period' deletable='false' movable='false'>
                                        <Num name='PERIOD' num={10} />
                                        <Next>
                                            <Block type='std_dev_multiplier_up' deletable='false' movable='false'>
                                                <Num name='UPMULTIPLIER' num={5} />
                                                <Next>
                                                    <Block type='std_dev_multiplier_down'>
                                                        <Num name='DOWNMULTIPLIER' num={5} />
                                                    </Block>
                                                </Next>
                                            </Block>
                                        </Next>
                                    </Block>
                                </Next>
                            </Block>
                        </Statement>
                    </Block>
                    <Block type='macda_statement'>
                        <Field name='MACDFIELDS_LIST'>1</Field>
                        <Statement name='STATEMENT'>
                            <Block type='input_list' deletable='false' movable='false'>
                                <Value name='INPUT_LIST' />
                                <Next>
                                    <Block type='fast_ema_period' deletable='false' movable='false'>
                                        <Num name='FAST_EMA_PERIOD' num={12} />
                                        <Next>
                                            <Block type='slow_ema_period' deletable='false' movable='false'>
                                                <Num name='SLOW_EMA_PERIOD' num={26} />
                                                <Next>
                                                    <Block type='signal_ema_period' deletable='false' movable='false'>
                                                        <Num name='SIGNAL_EMA_PERIOD' num={9} />
                                                    </Block>
                                                </Next>
                                            </Block>
                                        </Next>
                                    </Block>
                                </Next>
                            </Block>
                        </Statement>
                    </Block>
                </Category>

                <Category name={localize('Tick and candle analysis')} id='tick_analysis'>
                    <Block type='tick_analysis' />
                    <Block type='tick' />
                    <Block type='last_digit' />
                    <Block type='stat' />
                    <Block type='stat_list' />
                    <Block type='ticks' />
                    <Block type='lastDigitList' />
                    <Block type='check_direction' />
                    <Block type='is_candle_black' />
                    <Block type='read_ohlc'>
                        <Field name='OHLCFIELD_LIST'>open</Field>
                        <Field name='CANDLEINTERVAL_LIST'>default</Field>
                        <Num name='CANDLEINDEX' num={1} />
                    </Block>
                    <Block type='read_ohlc_obj' />
                    <Block type='ohlc_values' />
                    <Block type='ohlc_values_in_list' />
                    <Block type='get_ohlc'>
                        <Field name='CANDLEINTERVAL_LIST'>default</Field>
                        <Num name='CANDLEINDEX' num={1} />
                    </Block>
                    <Block type='ohlc' />
                </Category>

                <Category name={localize('Contract')} id='contract_details'>
                    <Block type='contract_check_result' />
                    <Block type='read_details' />
                    <Block type='sell_price' />
                    <Block type='check_sell' />
                    <Block type='payout' />
                    <Block type='ask_price' />
                </Category>

                <Category name={localize('Stats')} id='stats'>
                    <Block type='balance' />
                    <Block type='total_profit' />
                    <Block type='total_runs' />
                </Category>
            </Category>

            <Category id='utility' name={localize('Utility')}>
                <Category name={localize('Custom functions')} id='custom_functions' dynamic='PROCEDURE' />
                <Category name={localize('Variables')} id='variables' dynamic='VARIABLE' />

                <Category name={localize('Notifications')} id='notifications'>
                    <Block type='text_print'><Txt name='TEXT' /></Block>
                    <Block type='text_prompt_ext'>
                        <Field name='TYPE'>TEXT</Field>
                        <Txt name='TEXT' />
                    </Block>
                    <Block type='notify'>
                        <Field name='NOTIFICATION_TYPE'>success</Field>
                        <Txt name='MESSAGE' />
                    </Block>
                    <Block type='notify_telegram'>
                        <Txt name='TELEGRAM_ACCESS_TOKEN' text='' />
                        <Txt name='TELEGRAM_CHAT_ID' text='' />
                        <Txt name='TELEGRAM_MESSAGE' />
                    </Block>
                </Category>

                <Category name={localize('Time')} id='time'>
                    <Block type='epoch' />
                    <Block type='timeout' />
                    <Block type='tick_delay' />
                    <Block type='totimestamp'><Txt name='DATETIME' text='yyyy-mm-dd hh:mm:ss' /></Block>
                    <Block type='todatetime'><Num name='TIMESTAMP' num={0} /></Block>
                </Category>

                <Category name={localize('Math')} id='math'>
                    <Block type='math_number' />
                    <Block type='math_arithmetic'>
                        <Field name='OP'>ADD</Field>
                        <Num name='A' num={1} />
                        <Num name='B' num={1} />
                    </Block>
                    <Block type='math_single'>
                        <Field name='OP'>ROOT</Field>
                        <Num name='NUM' num={9} />
                    </Block>
                    <Block type='math_trig'>
                        <Field name='OP'>SIN</Field>
                        <Num name='NUM' num={45} />
                    </Block>
                    <Block type='math_constant' />
                    <Block type='math_number_property'>
                        <Mutation divisor_input='false' />
                        <Field name='PROPERTY'>EVEN</Field>
                        <Num name='NUMBER_TO_CHECK' num={0} />
                    </Block>
                    <Block type='math_change'>
                        <Field name='VAR' variabletype=''>item</Field>
                        <Num name='DELTA' num={1} />
                    </Block>
                    <Block type='math_on_list' />
                    <Block type='math_round'>
                        <Field name='OP'>ROUND</Field>
                        <Num name='NUM' num={3.1} />
                    </Block>
                    <Block type='math_modulo'>
                        <Num name='DIVIDEND' num={64} />
                        <Num name='DIVISOR' num={10} />
                    </Block>
                    <Block type='math_constrain'>
                        <Num name='Value' num={50} />
                        <Num name='LOW' num={1} />
                        <Num name='HIGH' num={100} />
                    </Block>
                    <Block type='math_random_int'>
                        <Num name='FROM' num={1} />
                        <Num name='TO' num={100} />
                    </Block>
                    <Block type='math_random_float' />
                </Category>

                <Category name={localize('Text')} id='text'>
                    <Block type='text'><Field name='TEXT'>abc</Field></Block>
                    <Block type='text_join'>
                        <Field name='VARIABLE' variabletype=''>text</Field>
                        <Statement name='STACK'>
                            <Block type='text_statement' movable='false'><Txt name='TEXT' /></Block>
                        </Statement>
                    </Block>
                    <Block type='text_append'>
                        <Field name='VAR' variabletype=''>text</Field>
                        <Txt name='TEXT' />
                    </Block>
                    <Block type='text_length'><Txt name='Value' /></Block>
                    <Block type='text_isEmpty'><Txt name='Value' text='' /></Block>
                    <Block type='text_indexOf'>
                        <Field name='END'>FIRST</Field>
                        <Value name='Value'>
                            <Block type='variables_get'><Field name='VAR' variabletype=''>text</Field></Block>
                        </Value>
                        <Txt name='FIND' />
                    </Block>
                    <Block type='text_charAt'>
                        <Mutation at='true' />
                        <Field name='WHERE'>FROM_START</Field>
                        <Value name='Value'>
                            <Block type='variables_get'><Field name='VAR' variabletype=''>item</Field></Block>
                        </Value>
                        <Value name='AT'>
                            <Shadow type='math_number_positive'><Field name='NUM'>1</Field></Shadow>
                        </Value>
                    </Block>
                    <Block type='text_getSubstring'>
                        <Mutation at1='true' at2='true' />
                        <Field name='WHERE1'>FROM_START</Field>
                        <Field name='WHERE2'>FROM_START</Field>
                        <Value name='STRING'>
                            <Block type='variables_get'><Field name='VAR' variabletype=''>text</Field></Block>
                        </Value>
                        <Value name='AT1'><Shadow type='math_number_positive'><Field name='NUM'>0</Field></Shadow></Value>
                        <Value name='AT2'><Shadow type='math_number_positive'><Field name='NUM'>2</Field></Shadow></Value>
                    </Block>
                    <Block type='text_changeCase'>
                        <Field name='CASE'>UPPERCASE</Field>
                        <Txt name='TEXT' />
                    </Block>
                    <Block type='text_trim'>
                        <Field name='MODE'>BOTH</Field>
                        <Txt name='TEXT' />
                    </Block>
                </Category>

                <Category name={localize('Logic')} id='logic'>
                    <Block type='controls_if' />
                    <Block type='logic_compare' />
                    <Block type='logic_operation' />
                    <Block type='logic_negate' />
                    <Block type='logic_boolean' />
                    <Block type='logic_null' />
                    <Block type='logic_ternary' />
                </Category>

                <Category name={localize('Lists')} id='lists'>
                    <Block type='lists_create_with'>
                        <Field name='VARIABLE' variabletype=''>list</Field>
                        <Statement name='STACK'>
                            <Block type='lists_statement' movable='false'>
                                <Next><Block type='lists_statement' movable='false' /></Next>
                            </Block>
                        </Statement>
                    </Block>
                    <Block type='lists_repeat'><Num name='NUM' num={5} /></Block>
                    <Block type='lists_length' />
                    <Block type='lists_isEmpty' />
                    <Block type='lists_indexOf' />
                    <Block type='lists_getIndex' />
                    <Block type='lists_setIndex' />
                    <Block type='lists_getSublist' />
                    <Block type='lists_split'>
                        <Mutation mode='SPLIT' />
                        <Field name='MODE'>SPLIT</Field>
                        <Txt name='DELIM' text=',' />
                    </Block>
                    <Block type='lists_sort' />
                </Category>

                <Category name={localize('Loops')} id='loops'>
                    <Block type='controls_repeat' />
                    <Block type='controls_repeat_ext' />
                    <Block type='controls_whileUntil' />
                    <Block type='controls_for' />
                    <Block type='controls_forEach' />
                    <Block type='controls_flow_statements' />
                </Category>

                <Category name={localize('Miscellaneous')} id='misc'>
                    <Block type='loader' />
                    <Block type='block_holder' />
                    <Block type='console'><Txt name='MESSAGE' /></Block>
                </Category>
            </Category>

            <Category id='custom_notification' name={localize('Custom Notification')}>
                <Block type='custom_notify'>
                    <Field name='NOTIFICATION_TYPE'>success</Field>
                    <Txt name='TITLE' text='Shakeey 254' />
                    <Txt name='MESSAGE' text='Trade done' />
                </Block>
                <Block type='notify'>
                    <Field name='NOTIFICATION_TYPE'>success</Field>
                    <Txt name='MESSAGE' />
                </Block>
                <Block type='notify_telegram'>
                    <Txt name='TELEGRAM_ACCESS_TOKEN' text='' />
                    <Txt name='TELEGRAM_CHAT_ID' text='' />
                    <Txt name='TELEGRAM_MESSAGE' />
                </Block>
            </Category>
        </Xml>
    );
