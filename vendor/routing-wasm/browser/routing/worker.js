// node_modules/@bufbuild/protobuf/dist/esm/is-message.js
function isMessage(arg, schema) {
  return arg !== null && typeof arg == "object" && "$typeName" in arg && typeof arg.$typeName == "string" ? schema === void 0 ? !0 : schema.typeName === arg.$typeName : !1;
}

// node_modules/@bufbuild/protobuf/dist/esm/descriptors.js
var ScalarType;
(function(ScalarType2) {
  ScalarType2[ScalarType2.DOUBLE = 1] = "DOUBLE", ScalarType2[ScalarType2.FLOAT = 2] = "FLOAT", ScalarType2[ScalarType2.INT64 = 3] = "INT64", ScalarType2[ScalarType2.UINT64 = 4] = "UINT64", ScalarType2[ScalarType2.INT32 = 5] = "INT32", ScalarType2[ScalarType2.FIXED64 = 6] = "FIXED64", ScalarType2[ScalarType2.FIXED32 = 7] = "FIXED32", ScalarType2[ScalarType2.BOOL = 8] = "BOOL", ScalarType2[ScalarType2.STRING = 9] = "STRING", ScalarType2[ScalarType2.BYTES = 12] = "BYTES", ScalarType2[ScalarType2.UINT32 = 13] = "UINT32", ScalarType2[ScalarType2.SFIXED32 = 15] = "SFIXED32", ScalarType2[ScalarType2.SFIXED64 = 16] = "SFIXED64", ScalarType2[ScalarType2.SINT32 = 17] = "SINT32", ScalarType2[ScalarType2.SINT64 = 18] = "SINT64";
})(ScalarType || (ScalarType = {}));

// node_modules/@bufbuild/protobuf/dist/esm/wire/varint.js
function varint64read() {
  let buf = this.buf, pos = this.pos, lo = 0, hi = 0;
  for (let shift = 0; shift < 28; shift += 7) {
    let b = buf[pos++];
    if (lo |= (b & 127) << shift, (b & 128) == 0) {
      this.pos = pos, this.assertBounds(), this.varint64Lo = lo, this.varint64Hi = hi;
      return;
    }
  }
  let middleByte = buf[pos++];
  if (lo |= (middleByte & 15) << 28, hi = (middleByte & 112) >> 4, (middleByte & 128) == 0) {
    this.pos = pos, this.assertBounds(), this.varint64Lo = lo, this.varint64Hi = hi;
    return;
  }
  for (let shift = 3; shift <= 31; shift += 7) {
    let b = buf[pos++];
    if (hi |= (b & 127) << shift, (b & 128) == 0) {
      this.pos = pos, this.assertBounds(), this.varint64Lo = lo, this.varint64Hi = hi;
      return;
    }
  }
  throw new Error("invalid varint");
}
var TWO_PWR_32_DBL = 4294967296;
function int64FromString(dec) {
  let minus = dec[0] === "-";
  minus && (dec = dec.slice(1));
  let base = 1e6, lowBits = 0, highBits = 0;
  function add1e6digit(begin, end) {
    let digit1e6 = Number(dec.slice(begin, end));
    highBits *= base, lowBits = lowBits * base + digit1e6, lowBits >= TWO_PWR_32_DBL && (highBits = highBits + (lowBits / TWO_PWR_32_DBL | 0), lowBits = lowBits % TWO_PWR_32_DBL);
  }
  return add1e6digit(-24, -18), add1e6digit(-18, -12), add1e6digit(-12, -6), add1e6digit(-6), minus ? negate(lowBits, highBits) : newBits(lowBits, highBits);
}
function int64ToString(lo, hi) {
  let bits = newBits(lo, hi), negative = bits.hi & 2147483648;
  negative && (bits = negate(bits.lo, bits.hi));
  let result = uInt64ToString(bits.lo, bits.hi);
  return negative ? "-" + result : result;
}
function uInt64ToString(lo, hi) {
  if ({ lo, hi } = toUnsigned(lo, hi), hi <= 2097151)
    return String(TWO_PWR_32_DBL * hi + lo);
  let low = lo & 16777215, mid = (lo >>> 24 | hi << 8) & 16777215, high = hi >> 16 & 65535, digitA = low + mid * 6777216 + high * 6710656, digitB = mid + high * 8147497, digitC = high * 2, base = 1e7;
  return digitA >= base && (digitB += Math.floor(digitA / base), digitA %= base), digitB >= base && (digitC += Math.floor(digitB / base), digitB %= base), digitC.toString() + decimalFrom1e7WithLeadingZeros(digitB) + decimalFrom1e7WithLeadingZeros(digitA);
}
function toUnsigned(lo, hi) {
  return { lo: lo >>> 0, hi: hi >>> 0 };
}
function newBits(lo, hi) {
  return { lo: lo | 0, hi: hi | 0 };
}
function negate(lowBits, highBits) {
  return highBits = ~highBits, lowBits ? lowBits = ~lowBits + 1 : highBits += 1, newBits(lowBits, highBits);
}
var decimalFrom1e7WithLeadingZeros = (digit1e7) => {
  let partial = String(digit1e7);
  return "0000000".slice(partial.length) + partial;
};
function varint32write(value, bytes) {
  if (value >>> 0 < 128) {
    bytes.push(value);
    return;
  }
  if (value >= 0) {
    for (; value > 127; )
      bytes.push(value & 127 | 128), value = value >>> 7;
    bytes.push(value);
  } else {
    for (let i = 0; i < 9; i++)
      bytes.push(value & 127 | 128), value = value >> 7;
    bytes.push(1);
  }
}
function varint32read() {
  let b = this.buf[this.pos++];
  if ((b & 128) === 0)
    return this.assertBounds(), b;
  let result = b & 127;
  if (b = this.buf[this.pos++], result |= (b & 127) << 7, (b & 128) === 0)
    return this.assertBounds(), result;
  if (b = this.buf[this.pos++], result |= (b & 127) << 14, (b & 128) === 0)
    return this.assertBounds(), result;
  if (b = this.buf[this.pos++], result |= (b & 127) << 21, (b & 128) === 0)
    return this.assertBounds(), result;
  b = this.buf[this.pos++], result |= (b & 15) << 28;
  for (let readBytes = 5; (b & 128) !== 0 && readBytes < 10; readBytes++)
    b = this.buf[this.pos++];
  if ((b & 128) !== 0)
    throw new Error("invalid varint");
  return this.assertBounds(), result >>> 0;
}

// node_modules/@bufbuild/protobuf/dist/esm/proto-int64.js
var protoInt64 = /* @__PURE__ */ makeInt64Support();
function makeInt64Support() {
  let dv = new DataView(new ArrayBuffer(8));
  if (typeof BigInt == "function" && typeof dv.getBigInt64 == "function" && typeof dv.getBigUint64 == "function" && typeof dv.setBigInt64 == "function" && typeof dv.setBigUint64 == "function" && (!!globalThis.Deno || !!globalThis.Bun || typeof process != "object" || typeof process.env != "object" || process.env.BUF_BIGINT_DISABLE !== "1")) {
    let MIN = BigInt("-9223372036854775808"), MAX = BigInt("9223372036854775807"), UMIN = BigInt("0"), UMAX = BigInt("18446744073709551615");
    return {
      zero: BigInt(0),
      supported: !0,
      parse(value) {
        let bi = typeof value == "bigint" ? value : BigInt(value);
        if (bi > MAX || bi < MIN)
          throw new Error(`invalid int64: ${value}`);
        return bi;
      },
      uParse(value) {
        let bi = typeof value == "bigint" ? value : BigInt(value);
        if (bi > UMAX || bi < UMIN)
          throw new Error(`invalid uint64: ${value}`);
        return bi;
      },
      enc(value) {
        return dv.setBigInt64(0, this.parse(value), !0), {
          lo: dv.getInt32(0, !0),
          hi: dv.getInt32(4, !0)
        };
      },
      uEnc(value) {
        return dv.setBigInt64(0, this.uParse(value), !0), {
          lo: dv.getInt32(0, !0),
          hi: dv.getInt32(4, !0)
        };
      },
      dec(lo, hi) {
        return dv.setInt32(0, lo, !0), dv.setInt32(4, hi, !0), dv.getBigInt64(0, !0);
      },
      uDec(lo, hi) {
        return dv.setInt32(0, lo, !0), dv.setInt32(4, hi, !0), dv.getBigUint64(0, !0);
      }
    };
  }
  return {
    zero: "0",
    supported: !1,
    parse(value) {
      return typeof value != "string" && (value = value.toString()), assertInt64String(value), value;
    },
    uParse(value) {
      return typeof value != "string" && (value = value.toString()), assertUInt64String(value), value;
    },
    enc(value) {
      return typeof value != "string" && (value = value.toString()), assertInt64String(value), int64FromString(value);
    },
    uEnc(value) {
      return typeof value != "string" && (value = value.toString()), assertUInt64String(value), int64FromString(value);
    },
    dec(lo, hi) {
      return int64ToString(lo, hi);
    },
    uDec(lo, hi) {
      return uInt64ToString(lo, hi);
    }
  };
}
function assertInt64String(value) {
  if (!/^-?[0-9]+$/.test(value))
    throw new Error("invalid int64: " + value);
}
function assertUInt64String(value) {
  if (!/^[0-9]+$/.test(value))
    throw new Error("invalid uint64: " + value);
}

// node_modules/@bufbuild/protobuf/dist/esm/reflect/scalar.js
function scalarZeroValue(type, longAsString) {
  switch (type) {
    case ScalarType.STRING:
      return "";
    case ScalarType.BOOL:
      return !1;
    case ScalarType.DOUBLE:
    case ScalarType.FLOAT:
      return 0;
    case ScalarType.INT64:
    case ScalarType.UINT64:
    case ScalarType.SFIXED64:
    case ScalarType.FIXED64:
    case ScalarType.SINT64:
      return longAsString ? "0" : protoInt64.zero;
    case ScalarType.BYTES:
      return new Uint8Array(0);
    default:
      return 0;
  }
}

// node_modules/@bufbuild/protobuf/dist/esm/reflect/unsafe.js
function unsafeIsSetExplicit(target, localName) {
  return Object.prototype.hasOwnProperty.call(target, localName) && target[localName] !== void 0;
}
function setOwn(obj, key2, value) {
  key2 === "__proto__" ? Object.defineProperty(obj, "__proto__", {
    value,
    writable: !0,
    enumerable: !0,
    configurable: !0
  }) : obj[key2] = value;
}

// node_modules/@bufbuild/protobuf/dist/esm/reflect/guard.js
function isObject(arg) {
  return arg !== null && typeof arg == "object" && !Array.isArray(arg);
}

// node_modules/@bufbuild/protobuf/dist/esm/wkt/wrappers.js
function isWrapperDesc(messageDesc2) {
  let f = messageDesc2.fields[0];
  return isWrapperTypeName(messageDesc2.typeName) && f !== void 0 && f.fieldKind == "scalar" && f.name == "value" && f.number == 1;
}
var wrapperTypeNames = /* @__PURE__ */ new Set([
  "google.protobuf.DoubleValue",
  "google.protobuf.FloatValue",
  "google.protobuf.Int64Value",
  "google.protobuf.UInt64Value",
  "google.protobuf.Int32Value",
  "google.protobuf.UInt32Value",
  "google.protobuf.BoolValue",
  "google.protobuf.StringValue",
  "google.protobuf.BytesValue"
]);
function isWrapperTypeName(name) {
  return wrapperTypeNames.has(name);
}

// node_modules/@bufbuild/protobuf/dist/esm/create.js
var EDITION_PROTO3 = 999, EDITION_PROTO2 = 998, IMPLICIT = 2;
function create(schema, init) {
  return isMessage(init, schema) ? init : compiledCreate(schema)(init);
}
var compiledCreates = /* @__PURE__ */ new WeakMap();
function compiledCreate(desc) {
  let compiled = compiledCreates.get(desc);
  return compiled === void 0 && (compiled = compileCreate(desc), compiledCreates.set(desc, compiled)), compiled;
}
var INIT_SINGULAR = 0, INIT_LIST = 1, INIT_MAP = 2, INIT_ONEOF = 3;
function compileCreate(desc) {
  let typeName = desc.typeName, { properties, prototype } = compileInitMessage(desc);
  return (init) => {
    let message;
    prototype !== void 0 ? (message = Object.create(prototype), message.$typeName = typeName) : message = { $typeName: typeName };
    for (let i = 0; i < properties.length; i++) {
      let property = properties[i], name = property.name, initValue = init?.[name];
      switch (property.kind) {
        case INIT_SINGULAR:
          initValue != null ? message[name] = property.convert !== void 0 ? property.convert(initValue) : initValue : property.constant !== void 0 && (message[name] = property.constant);
          break;
        case INIT_LIST:
          message[name] = property.convert !== void 0 && Array.isArray(initValue) ? initValue.map(property.convert) : initValue ?? [];
          break;
        case INIT_MAP:
          if (property.convert === void 0 || !isObject(initValue))
            message[name] = initValue ?? {};
          else {
            let converted = {}, keys = Object.keys(initValue);
            for (let k = 0; k < keys.length; k++)
              setOwn(converted, keys[k], property.convert(initValue[keys[k]]));
            message[name] = converted;
          }
          break;
        case INIT_ONEOF: {
          let oneofValue = initValue;
          if (oneofValue?.case != null) {
            let convert = property.convert.get(oneofValue.case);
            if (convert !== void 0) {
              message[name] = {
                case: oneofValue.case,
                value: convert(oneofValue.value)
              };
              break;
            }
          }
          message[name] = { case: void 0 };
          break;
        }
      }
    }
    return message;
  };
}
function compileInitMessage(desc) {
  var _a, _b;
  let properties = [], prototype = {}, usePrototype = needsPrototypeChain(desc);
  for (let member of desc.members) {
    let name = member.localName;
    if (member.kind == "oneof") {
      properties.push({
        name,
        kind: INIT_ONEOF,
        constant: void 0,
        convert: compileConvertOneof(member)
      });
      continue;
    }
    switch (member.fieldKind) {
      case "message": {
        properties.push({
          name,
          kind: INIT_SINGULAR,
          constant: void 0,
          convert: compileConvertMessage(member)
        });
        break;
      }
      case "list": {
        properties.push({
          name,
          kind: INIT_LIST,
          constant: void 0,
          convert: member.listKind == "message" ? (_a = compileConvertMessage(member)) !== null && _a !== void 0 ? _a : ((value) => value) : member.scalar == ScalarType.BYTES ? toU8Arr : void 0
        });
        break;
      }
      case "map": {
        properties.push({
          name,
          kind: INIT_MAP,
          constant: void 0,
          convert: member.mapKind == "message" ? (_b = compileConvertMessage(member)) !== null && _b !== void 0 ? _b : ((value) => value) : member.scalar == ScalarType.BYTES ? toU8Arr : void 0
        });
        break;
      }
      default: {
        let zeroValue = createZeroValue(member);
        properties.push({
          name,
          kind: INIT_SINGULAR,
          constant: member.presence == IMPLICIT ? zeroValue : void 0,
          convert: member.fieldKind == "scalar" && member.scalar == ScalarType.BYTES ? toU8Arr : void 0
        }), usePrototype && (prototype[name] = zeroValue);
        break;
      }
    }
  }
  return {
    properties,
    prototype: usePrototype ? prototype : void 0
  };
}
function compileConvertOneof(oneof) {
  let converters = /* @__PURE__ */ new Map();
  for (let field of oneof.fields) {
    let convert;
    field.fieldKind == "message" ? convert = compileConvertMessage(field) : field.fieldKind == "scalar" && field.scalar == ScalarType.BYTES && (convert = toU8Arr), converters.set(field.localName, convert ?? ((value) => value));
  }
  return converters;
}
function compileConvertMessage(field) {
  if (field.fieldKind == "message" && !field.oneof && isWrapperDesc(field.message))
    return field.message.fields[0].scalar == ScalarType.BYTES ? toU8Arr : void 0;
  if (field.message.typeName == "google.protobuf.Struct" && field.parent.typeName !== "google.protobuf.Value")
    return;
  let messageDesc2 = field.message, compiled;
  return (value) => !isObject(value) || isMessage(value, messageDesc2) ? value : (compiled ?? (compiled = compiledCreate(messageDesc2)), compiled(value));
}
function toU8Arr(value) {
  return Array.isArray(value) ? new Uint8Array(value) : value;
}
function needsPrototypeChain(desc) {
  switch (desc.file.edition) {
    case EDITION_PROTO3:
      return !1;
    case EDITION_PROTO2:
      return !0;
    default:
      return desc.fields.some((f) => f.presence != IMPLICIT && f.fieldKind != "message" && !f.oneof);
  }
}
function createZeroValue(field) {
  let defaultValue = field.getDefaultValue();
  return defaultValue !== void 0 ? field.fieldKind == "scalar" && field.longAsString ? defaultValue.toString() : defaultValue : field.fieldKind == "scalar" ? scalarZeroValue(field.scalar, field.longAsString) : field.enum.values[0].number;
}

// node_modules/@bufbuild/protobuf/dist/esm/reflect/error.js
var FieldError = class extends Error {
  constructor(fieldOrOneof, message, name = "FieldValueInvalidError") {
    super(message), this.name = name, this.field = () => fieldOrOneof;
  }
};

// node_modules/@bufbuild/protobuf/dist/esm/wire/text-encoding.js
var te;
function configureTextEncoding(textEncoding) {
  var _a;
  te = Object.assign(Object.assign({}, textEncoding), { encodeUtf8Into: (_a = textEncoding.encodeUtf8Into) !== null && _a !== void 0 ? _a : emulateEncodeInto(textEncoding.encodeUtf8.bind(textEncoding)) });
}
function getTextEncoding() {
  if (!te) {
    let globals = globalThis;
    if (!globals.TextEncoder || !globals.TextDecoder)
      throw new Error("encoding API missing: install TextEncoder and TextDecoder on globalThis");
    let textEncoder = new globals.TextEncoder(), textDecoder = new globals.TextDecoder("utf-8", {
      ignoreBOM: !0
    }), textDecoderStrict, config = {
      encodeUtf8(text) {
        return textEncoder.encode(text);
      },
      decodeUtf8(bytes, strict) {
        return strict ? (textDecoderStrict || (textDecoderStrict = new globals.TextDecoder("utf-8", {
          fatal: !0,
          ignoreBOM: !0
        })), textDecoderStrict.decode(bytes)) : textDecoder.decode(bytes);
      },
      checkUtf8(text) {
        try {
          return encodeURIComponent(text), !0;
        } catch {
          return !1;
        }
      }
    };
    textEncoder.encodeInto && (config.encodeUtf8Into = textEncoder.encodeInto.bind(textEncoder));
    let nativeStringIsWellFormed = String.prototype.isWellFormed;
    nativeStringIsWellFormed && (config.checkUtf8 = (text) => nativeStringIsWellFormed.call(text)), configureTextEncoding(config);
  }
  return te;
}
function emulateEncodeInto(encodeUtf8) {
  return (text, dest) => {
    let bytes = encodeUtf8(text);
    return dest.set(bytes), { written: bytes.byteLength };
  };
}

// node_modules/@bufbuild/protobuf/dist/esm/wire/binary-encoding.js
var WireType;
(function(WireType2) {
  WireType2[WireType2.Varint = 0] = "Varint", WireType2[WireType2.Bit64 = 1] = "Bit64", WireType2[WireType2.LengthDelimited = 2] = "LengthDelimited", WireType2[WireType2.StartGroup = 3] = "StartGroup", WireType2[WireType2.EndGroup = 4] = "EndGroup", WireType2[WireType2.Bit32 = 5] = "Bit32";
})(WireType || (WireType = {}));
var UINT32_MAX = 4294967295, INT32_MAX = 2147483647, INT32_MIN = -2147483648, BinaryWriter = class {
  constructor(encodeUtf8) {
    this.stackPos = [], this.encodeUtf8Into = encodeUtf8 ? emulateEncodeInto(encodeUtf8) : getTextEncoding().encodeUtf8Into, this.buffer = EMPTY_BUFFER, this.viewCache = EMPTY_VIEW, this.pos = 0;
  }
  ensureCapacity(size) {
    let required = this.pos + size;
    if (required > this.buffer.length) {
      let newLen = this.buffer.length || INITIAL_SIZE;
      for (; newLen < required; )
        newLen *= 2;
      let newBuf = new Uint8Array(newLen);
      this.pos > 0 && newBuf.set(this.buffer), this.buffer = newBuf;
    }
  }
  /**
   * The DataView over `buffer`, rebuilt only if the buffer has grown since it
   * was last used.
   */
  view() {
    let bytes = this.buffer, view = this.viewCache;
    if (view.byteLength === bytes.byteLength)
      return view;
    let newView = new DataView(bytes.buffer);
    return this.viewCache = newView, newView;
  }
  /**
   * Return all bytes written and reset this writer.
   */
  finish() {
    let result = this.buffer.slice(0, this.pos);
    return this.pos = 0, this.stackPos = [], result;
  }
  /**
   * Start a new fork for length-delimited data like a message
   * or a packed repeated field.
   *
   * Must be joined later with `join()`.
   */
  fork() {
    return this.stackPos.push(this.pos), this.ensureCapacity(DEFAULT_LEN_PREFIX_SIZE), this.buffer[this.pos++] = 0, this;
  }
  /**
   * Join the last fork. Write its length and bytes, then
   * return to the previous state.
   */
  join() {
    let forkPos = this.stackPos.pop();
    if (forkPos === void 0)
      throw new Error("invalid state, fork stack empty");
    let len = this.pos - forkPos - DEFAULT_LEN_PREFIX_SIZE, lenPrefixSize = varint32Size(len);
    return lenPrefixSize > DEFAULT_LEN_PREFIX_SIZE && (this.ensureCapacity(lenPrefixSize - DEFAULT_LEN_PREFIX_SIZE), this.buffer.copyWithin(forkPos + lenPrefixSize, forkPos + DEFAULT_LEN_PREFIX_SIZE, this.pos)), this.pos = forkPos, this.uint32(len), this.pos += len, this;
  }
  /**
   * Writes a tag (field number and wire type).
   *
   * Equivalent to `uint32( (fieldNo << 3 | type) >>> 0 )`.
   *
   * Generated code should compute the tag ahead of time and call `uint32()`.
   */
  tag(fieldNo, type) {
    return this.uint32((fieldNo << 3 | type) >>> 0);
  }
  /**
   * Write a chunk of raw bytes.
   */
  raw(chunk) {
    return this.ensureCapacity(chunk.length), this.buffer.set(chunk, this.pos), this.pos += chunk.length, this;
  }
  /**
   * Write a `uint32` value, an unsigned 32 bit varint.
   */
  uint32(value) {
    if (assertUInt32(value), this.ensureCapacity(5), value < 128)
      return this.buffer[this.pos++] = value, this;
    for (; value > 127; )
      this.buffer[this.pos++] = value & 127 | 128, value >>>= 7;
    return this.buffer[this.pos++] = value, this;
  }
  /**
   * Write a `int32` value, a signed 32 bit varint.
   */
  int32(value) {
    if (assertInt32(value), value >= 0)
      return this.uint32(value);
    this.ensureCapacity(10);
    for (let i = 0; i < 9; i++)
      this.buffer[this.pos++] = value & 127 | 128, value >>= 7;
    return this.buffer[this.pos++] = 1, this;
  }
  /**
   * Write a `bool` value, a varint.
   */
  bool(value) {
    return this.ensureCapacity(1), this.buffer[this.pos++] = value ? 1 : 0, this;
  }
  /**
   * Write a `bytes` value, length-delimited arbitrary data.
   */
  bytes(value) {
    return this.uint32(value.byteLength), this.raw(value);
  }
  /**
   * Write a `string` value, length-delimited data converted to UTF-8 text.
   */
  string(value) {
    typeof value != "string" && (value = String(value));
    let len = value.length;
    if (len <= ASCII_MAX_LENGTH) {
      this.ensureCapacity(len + 1);
      let ascii = this.buffer, pos = this.pos;
      ascii[pos++] = len;
      let i = 0;
      for (; i < len; i++) {
        let code = value.charCodeAt(i);
        if (code > 127)
          break;
        ascii[pos++] = code;
      }
      if (i == len)
        return this.pos = pos, this;
    }
    this.ensureCapacity(len * 3 + 5);
    let lenPrefixSizeGuess = varint32Size(len), buf = this.buffer, start = this.pos, { written } = this.encodeUtf8Into(value, buf.subarray(start + lenPrefixSizeGuess)), lenPrefixSize = varint32Size(written);
    return lenPrefixSize != lenPrefixSizeGuess && buf.copyWithin(start + lenPrefixSize, start + lenPrefixSizeGuess, start + lenPrefixSizeGuess + written), this.uint32(written), this.pos += written, this;
  }
  /**
   * Write a `float` value, 32-bit floating point number.
   */
  float(value) {
    return assertFloat32(value), this.ensureCapacity(4), this.view().setFloat32(this.pos, value, !0), this.pos += 4, this;
  }
  /**
   * Write a `double` value, a 64-bit floating point number.
   */
  double(value) {
    return this.ensureCapacity(8), this.view().setFloat64(this.pos, value, !0), this.pos += 8, this;
  }
  /**
   * Write a `fixed32` value, an unsigned, fixed-length 32-bit integer.
   */
  fixed32(value) {
    return assertUInt32(value), this.ensureCapacity(4), this.view().setUint32(this.pos, value, !0), this.pos += 4, this;
  }
  /**
   * Write a `sfixed32` value, a signed, fixed-length 32-bit integer.
   */
  sfixed32(value) {
    return assertInt32(value), this.ensureCapacity(4), this.view().setInt32(this.pos, value, !0), this.pos += 4, this;
  }
  /**
   * Write a `sint32` value, a signed, zigzag-encoded 32-bit varint.
   */
  sint32(value) {
    return assertInt32(value), this.uint32((value << 1 ^ value >> 31) >>> 0);
  }
  /**
   * Write a `sfixed64` value, a signed, fixed-length 64-bit integer.
   */
  sfixed64(value) {
    let tc = protoInt64.enc(value);
    this.ensureCapacity(8);
    let view = this.view();
    return view.setInt32(this.pos, tc.lo, !0), view.setInt32(this.pos + 4, tc.hi, !0), this.pos += 8, this;
  }
  /**
   * Write a `fixed64` value, an unsigned, fixed-length 64 bit integer.
   */
  fixed64(value) {
    let tc = protoInt64.uEnc(value);
    this.ensureCapacity(8);
    let view = this.view();
    return view.setInt32(this.pos, tc.lo, !0), view.setInt32(this.pos + 4, tc.hi, !0), this.pos += 8, this;
  }
  /**
   * Write a `int64` value, a signed 64-bit varint.
   */
  int64(value) {
    let tc = protoInt64.enc(value);
    return this.writeVarint64(tc.lo, tc.hi);
  }
  /**
   * Write a `sint64` value, a signed, zig-zag-encoded 64-bit varint.
   */
  sint64(value) {
    let tc = protoInt64.enc(value), sign = tc.hi >> 31, lo = tc.lo << 1 ^ sign, hi = (tc.hi << 1 | tc.lo >>> 31) ^ sign;
    return this.writeVarint64(lo, hi);
  }
  /**
   * Write a `uint64` value, an unsigned 64-bit varint.
   */
  uint64(value) {
    let tc = protoInt64.uEnc(value);
    return this.writeVarint64(tc.lo, tc.hi);
  }
  /**
   * Write a 64-bit varint directly into the buffer. Accepts the value as
   * split low/high 32-bit words.
   *
   * Ported from varint64write() to avoid the intermediate number[] buffer.
   * See https://github.com/protocolbuffers/protobuf/blob/8a71927d74a4ce34efe2d8769fda198f52d20d12/js/experimental/runtime/kernel/writer.js#L344
   */
  writeVarint64(lo, hi) {
    this.ensureCapacity(10);
    let buf = this.buffer, pos = this.pos;
    for (let i = 0; i < 28; i = i + 7) {
      let shift = lo >>> i, hasNext = !(!(shift >>> 7) && hi == 0);
      if (buf[pos++] = (hasNext ? shift | 128 : shift) & 255, !hasNext)
        return this.pos = pos, this;
    }
    let splitBits = lo >>> 28 & 15 | (hi & 7) << 4, hasMoreBits = hi >> 3 != 0;
    if (buf[pos++] = (hasMoreBits ? splitBits | 128 : splitBits) & 255, !hasMoreBits)
      return this.pos = pos, this;
    for (let i = 3; i < 31; i = i + 7) {
      let shift = hi >>> i, hasNext = !!(shift >>> 7);
      if (buf[pos++] = (hasNext ? shift | 128 : shift) & 255, !hasNext)
        return this.pos = pos, this;
    }
    return buf[pos++] = hi >>> 31 & 1, this.pos = pos, this;
  }
}, INITIAL_SIZE = 128, DEFAULT_LEN_PREFIX_SIZE = 1, EMPTY_BUFFER = new Uint8Array(0), EMPTY_VIEW = new DataView(EMPTY_BUFFER.buffer), ASCII_MAX_LENGTH = 32;
function varint32Size(value) {
  return value < 128 ? 1 : value < 16384 ? 2 : value < 2097152 ? 3 : value < 268435456 ? 4 : 5;
}
var BinaryReader = class {
  constructor(buf, decodeUtf8 = getTextEncoding().decodeUtf8) {
    this.decodeUtf8 = decodeUtf8, this.varint64Lo = 0, this.varint64Hi = 0, this.varint64 = varint64read, this.uint32 = varint32read, this.buf = buf, this.len = buf.length, this.pos = 0, this.view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  }
  /**
   * Reads a tag - field number and wire type. Tags are uint32 varints; values
   * that do not fit in uint32 are rejected.
   */
  tag() {
    let start = this.pos, tag = this.uint32(), bytesRead = this.pos - start;
    if (bytesRead > 5 || bytesRead == 5 && this.buf[this.pos - 1] > 15)
      throw new Error("illegal tag: varint overflows uint32");
    let fieldNo = tag >>> 3, wireType = tag & 7;
    if (fieldNo <= 0 || wireType > 5)
      throw new Error("illegal tag: field no " + fieldNo + " wire type " + wireType);
    return [fieldNo, wireType];
  }
  /**
   * Skip one element and return the skipped data.
   *
   * When skipping StartGroup, provide the tags field number to check for
   * matching field number in the EndGroup tag. Recursion into nested groups
   * is guarded by the `recursionLimit` argument: When the limit is reached,
   * this method throws.
   */
  skip(wireType, fieldNo, recursionLimit = 100) {
    let start = this.pos;
    switch (wireType) {
      case WireType.Varint:
        for (; this.buf[this.pos++] & 128; )
          ;
        break;
      // @ts-ignore TS7029: Fallthrough case in switch -- ignore instead of expect-error for compiler settings without noFallthroughCasesInSwitch: true
      case WireType.Bit64:
        this.pos += 4;
      case WireType.Bit32:
        this.pos += 4;
        break;
      case WireType.LengthDelimited:
        let len = this.uint32();
        this.pos += len;
        break;
      case WireType.StartGroup:
        if (recursionLimit <= 0)
          throw new Error("maximum recursion depth reached");
        for (; ; ) {
          let [fn, wt] = this.tag();
          if (wt === WireType.EndGroup) {
            if (fieldNo !== void 0 && fn !== fieldNo)
              throw new Error("invalid end group tag");
            break;
          }
          this.skip(wt, fn, recursionLimit - 1);
        }
        break;
      default:
        throw new Error("cant skip wire type " + wireType);
    }
    return this.assertBounds(), this.buf.subarray(start, this.pos);
  }
  /**
   * Throws error if position in byte array is out of range.
   */
  assertBounds() {
    if (this.pos > this.len)
      throw new RangeError("premature EOF");
  }
  /**
   * Read a `int32` field, a signed 32 bit varint.
   */
  int32() {
    return this.uint32() | 0;
  }
  /**
   * Read a `sint32` field, a signed, zigzag-encoded 32-bit varint.
   */
  sint32() {
    let zze = this.uint32();
    return zze >>> 1 ^ -(zze & 1);
  }
  /**
   * Read a `int64` field, a signed 64-bit varint.
   */
  int64() {
    return this.varint64(), protoInt64.dec(this.varint64Lo, this.varint64Hi);
  }
  /**
   * Read a `uint64` field, an unsigned 64-bit varint.
   */
  uint64() {
    return this.varint64(), protoInt64.uDec(this.varint64Lo, this.varint64Hi);
  }
  /**
   * Read a `sint64` field, a signed, zig-zag-encoded 64-bit varint.
   */
  sint64() {
    this.varint64();
    let lo = this.varint64Lo, hi = this.varint64Hi, s = -(lo & 1);
    return lo = (lo >>> 1 | (hi & 1) << 31) ^ s, hi = hi >>> 1 ^ s, protoInt64.dec(lo, hi);
  }
  /**
   * Read a `bool` field, a variant.
   */
  bool() {
    let b = this.buf[this.pos];
    return b < 128 ? (this.pos++, b !== 0) : (this.varint64(), this.varint64Lo !== 0 || this.varint64Hi !== 0);
  }
  /**
   * Read a `fixed32` field, an unsigned, fixed-length 32-bit integer.
   */
  fixed32() {
    return this.view.getUint32((this.pos += 4) - 4, !0);
  }
  /**
   * Read a `sfixed32` field, a signed, fixed-length 32-bit integer.
   */
  sfixed32() {
    return this.view.getInt32((this.pos += 4) - 4, !0);
  }
  /**
   * Read a `fixed64` field, an unsigned, fixed-length 64 bit integer.
   */
  fixed64() {
    return protoInt64.uDec(this.sfixed32(), this.sfixed32());
  }
  /**
   * Read a `fixed64` field, a signed, fixed-length 64-bit integer.
   */
  sfixed64() {
    return protoInt64.dec(this.sfixed32(), this.sfixed32());
  }
  /**
   * Read a `float` field, 32-bit floating point number.
   */
  float() {
    return this.view.getFloat32((this.pos += 4) - 4, !0);
  }
  /**
   * Read a `double` field, a 64-bit floating point number.
   */
  double() {
    return this.view.getFloat64((this.pos += 8) - 8, !0);
  }
  /**
   * Read a `bytes` field, length-delimited arbitrary data.
   */
  bytes() {
    let len = this.uint32(), start = this.pos;
    return this.pos += len, this.assertBounds(), this.buf.subarray(start, start + len);
  }
  /**
   * Read a `string` field, length-delimited data converted to UTF-8 text. If
   * `strict` is true, throw on invalid UTF-8 instead of substituting U+FFFD.
   */
  string(strict) {
    let len = this.uint32(), start = this.pos;
    this.pos += len, this.assertBounds();
    let buf = this.buf;
    if (len <= ASCII_MAX_LENGTH) {
      let codes = new Array(len);
      for (let i = 0; i < len; i++) {
        let byte = buf[start + i];
        if (byte > 127)
          return this.decodeUtf8(buf.subarray(start, this.pos), strict);
        codes[i] = byte;
      }
      return String.fromCharCode.apply(String, codes);
    }
    return this.decodeUtf8(buf.subarray(start, this.pos), strict);
  }
};
function assertInt32(arg) {
  if (typeof arg == "string")
    arg = Number(arg);
  else if (typeof arg != "number")
    throw new Error("invalid int32: " + typeof arg);
  if (!Number.isInteger(arg) || arg > INT32_MAX || arg < INT32_MIN)
    throw new Error("invalid int32: " + arg);
}
function assertUInt32(arg) {
  if (typeof arg == "string")
    arg = Number(arg);
  else if (typeof arg != "number")
    throw new Error("invalid uint32: " + typeof arg);
  if (!Number.isInteger(arg) || arg > UINT32_MAX || arg < 0)
    throw new Error("invalid uint32: " + arg);
}
function assertFloat32(arg) {
  if (typeof arg == "string") {
    let o = arg;
    if (arg = Number(arg), Number.isNaN(arg) && o !== "NaN")
      throw new Error("invalid float32: " + o);
  } else if (typeof arg != "number")
    throw new Error("invalid float32: " + typeof arg);
  if (!Number.isFinite(Math.fround(arg)) && Number.isFinite(arg))
    throw new Error("invalid float32: " + arg);
}

// node_modules/@bufbuild/protobuf/dist/esm/reflect/message.js
var NULL_VALUE = 0;
function localMessageMapper(field) {
  if (usesJsonRepresentation(field))
    return {
      toMessage: (local) => wktStructToReflect(local),
      toLocal: (message) => wktStructToLocal(message)
    };
  if (field.fieldKind == "message" && !field.oneof && isWrapperDesc(field.message)) {
    let wrapperDesc = field.message, valueLocalName = wrapperDesc.fields[0].localName;
    return {
      toMessage: (local) => {
        let message = create(wrapperDesc);
        return local !== void 0 && (message[valueLocalName] = local), message;
      },
      toLocal: (message) => message[valueLocalName]
    };
  }
  let childDesc = field.message;
  return {
    toMessage: (local) => local === void 0 ? create(childDesc) : local,
    toLocal: (message) => message
  };
}
function usesJsonRepresentation(field) {
  return field.message.typeName == "google.protobuf.Struct" && field.parent.typeName != "google.protobuf.Value";
}
function wktStructToReflect(json) {
  let struct = {
    $typeName: "google.protobuf.Struct",
    fields: {}
  };
  if (isObject(json))
    for (let k of Object.keys(json))
      setOwn(struct.fields, k, wktValueToReflect(json[k]));
  return struct;
}
function wktStructToLocal(val) {
  let json = {};
  for (let k of Object.keys(val.fields))
    setOwn(json, k, wktValueToLocal(val.fields[k]));
  return json;
}
function wktValueToLocal(val) {
  switch (val.kind.case) {
    case "structValue":
      return wktStructToLocal(val.kind.value);
    case "listValue":
      return val.kind.value.values.map(wktValueToLocal);
    case "nullValue":
    case void 0:
      return null;
    default:
      return val.kind.value;
  }
}
function wktValueToReflect(json) {
  let value = {
    $typeName: "google.protobuf.Value",
    kind: { case: void 0 }
  };
  switch (typeof json) {
    case "number":
      value.kind = { case: "numberValue", value: json };
      break;
    case "string":
      value.kind = { case: "stringValue", value: json };
      break;
    case "boolean":
      value.kind = { case: "boolValue", value: json };
      break;
    case "object":
      if (json === null)
        value.kind = { case: "nullValue", value: NULL_VALUE };
      else if (Array.isArray(json)) {
        let listValue = {
          $typeName: "google.protobuf.ListValue",
          values: []
        };
        if (Array.isArray(json))
          for (let e of json)
            listValue.values.push(wktValueToReflect(e));
        value.kind = {
          case: "listValue",
          value: listValue
        };
      } else
        value.kind = {
          case: "structValue",
          value: wktStructToReflect(json)
        };
      break;
  }
  return value;
}

// node_modules/@bufbuild/protobuf/dist/esm/wire/base64-encoding.js
var nativeSetFromBase64 = Uint8Array.prototype.setFromBase64;
function base64Decode(base64Str) {
  let len = base64Str.length, size = len - (len + 3 >> 2);
  (len & 3) == 0 && base64Str[len - 1] == "=" && (size -= base64Str[len - 2] == "=" ? 2 : 1);
  let bytes = new Uint8Array(size), written = -1;
  if (nativeSetFromBase64)
    try {
      let result = nativeSetFromBase64.call(bytes, base64Str);
      result.read == len && (written = result.written);
    } catch {
    }
  return written < 0 && (written = setFromBase64(bytes, base64Str)), written == size ? bytes : bytes.subarray(0, written);
}
function setFromBase64(bytes, base64Str) {
  let table = getDecodeTable(), bytePos = 0, groupPos = 0, b, p = 0;
  for (let i = 0; i < base64Str.length; i++) {
    if (b = table[base64Str.charCodeAt(i)], b === void 0)
      switch (base64Str[i]) {
        // @ts-ignore TS7029: Fallthrough case in switch -- ignore instead of expect-error for compiler settings without noFallthroughCasesInSwitch: true
        case "=":
          groupPos = 0;
        // reset state when padding found
        case `
`:
        case "\r":
        case "	":
        case " ":
          continue;
        // skip white-space, and padding
        default:
          throw Error("invalid base64 string");
      }
    switch (groupPos) {
      case 0:
        p = b, groupPos = 1;
        break;
      case 1:
        bytes[bytePos++] = p << 2 | (b & 48) >> 4, p = b, groupPos = 2;
        break;
      case 2:
        bytes[bytePos++] = (p & 15) << 4 | (b & 60) >> 2, p = b, groupPos = 3;
        break;
      case 3:
        bytes[bytePos++] = (p & 3) << 6 | b, groupPos = 0;
        break;
    }
  }
  if (groupPos == 1)
    throw Error("invalid base64 string");
  return bytePos;
}
var nativeToBase64 = Uint8Array.prototype.toBase64;
var encodeTableStd, encodeTableUrl, decodeTable;
function getEncodeTable(encoding) {
  return encodeTableStd || (encodeTableStd = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/".split(""), encodeTableUrl = encodeTableStd.slice(0, -2).concat("-", "_")), encoding == "url" ? (
    // biome-ignore lint/style/noNonNullAssertion: TS fails to narrow down
    encodeTableUrl
  ) : encodeTableStd;
}
function getDecodeTable() {
  if (!decodeTable) {
    decodeTable = [];
    let encodeTable = getEncodeTable("std");
    for (let i = 0; i < encodeTable.length; i++)
      decodeTable[encodeTable[i].charCodeAt(0)] = i;
    decodeTable[45] = encodeTable.indexOf("+"), decodeTable[95] = encodeTable.indexOf("/");
  }
  return decodeTable;
}

// node_modules/@bufbuild/protobuf/dist/esm/reflect/names.js
function protoCamelCase(snakeCase) {
  let capNext = !1, b = [];
  for (let i = 0; i < snakeCase.length; i++) {
    let c = snakeCase.charAt(i);
    switch (c) {
      case "_":
        capNext = !0;
        break;
      case "0":
      case "1":
      case "2":
      case "3":
      case "4":
      case "5":
      case "6":
      case "7":
      case "8":
      case "9":
        b.push(c), capNext = !1;
        break;
      default:
        capNext && (capNext = !1, c = c.toUpperCase()), b.push(c);
        break;
    }
  }
  return b.join("");
}
var reservedObjectProperties = /* @__PURE__ */ new Set([
  // names reserved by JavaScript
  "constructor",
  "toString",
  "toJSON",
  "valueOf"
]);
function safeObjectProperty(name) {
  return reservedObjectProperties.has(name) ? name + "$" : name;
}

// node_modules/@bufbuild/protobuf/dist/esm/codegenv2/restore-json-names.js
function restoreJsonNames(message) {
  for (let f of message.field)
    unsafeIsSetExplicit(f, "jsonName") || (f.jsonName = protoCamelCase(f.name));
  message.nestedType.forEach(restoreJsonNames);
}

// node_modules/@bufbuild/protobuf/dist/esm/wire/text-format.js
function parseTextFormatEnumValue(descEnum, value) {
  let enumValue = descEnum.values.find((v) => v.name === value);
  if (!enumValue)
    throw new Error(`cannot parse ${descEnum} default value: ${value}`);
  return enumValue.number;
}
function parseTextFormatScalarValue(type, value) {
  switch (type) {
    case ScalarType.STRING:
      return value;
    case ScalarType.BYTES: {
      let u = unescapeBytesDefaultValue(value);
      if (u === !1)
        throw new Error(`cannot parse ${ScalarType[type]} default value: ${value}`);
      return u;
    }
    case ScalarType.INT64:
    case ScalarType.SFIXED64:
    case ScalarType.SINT64:
      return protoInt64.parse(value);
    case ScalarType.UINT64:
    case ScalarType.FIXED64:
      return protoInt64.uParse(value);
    case ScalarType.DOUBLE:
    case ScalarType.FLOAT:
      switch (value) {
        case "inf":
          return Number.POSITIVE_INFINITY;
        case "-inf":
          return Number.NEGATIVE_INFINITY;
        case "nan":
          return Number.NaN;
        default:
          return parseFloat(value);
      }
    case ScalarType.BOOL:
      return value === "true";
    case ScalarType.INT32:
    case ScalarType.UINT32:
    case ScalarType.SINT32:
    case ScalarType.FIXED32:
    case ScalarType.SFIXED32:
      return parseInt(value, 10);
  }
}
function unescapeBytesDefaultValue(str) {
  let b = [], input = {
    tail: str,
    c: "",
    next() {
      return this.tail.length == 0 ? !1 : (this.c = this.tail[0], this.tail = this.tail.substring(1), !0);
    },
    take(n) {
      if (this.tail.length >= n) {
        let r = this.tail.substring(0, n);
        return this.tail = this.tail.substring(n), r;
      }
      return !1;
    }
  };
  for (; input.next(); )
    switch (input.c) {
      case "\\":
        if (input.next())
          switch (input.c) {
            case "\\":
              b.push(input.c.charCodeAt(0));
              break;
            case "b":
              b.push(8);
              break;
            case "f":
              b.push(12);
              break;
            case "n":
              b.push(10);
              break;
            case "r":
              b.push(13);
              break;
            case "t":
              b.push(9);
              break;
            case "v":
              b.push(11);
              break;
            case "0":
            case "1":
            case "2":
            case "3":
            case "4":
            case "5":
            case "6":
            case "7": {
              let s = input.c, t = input.take(2);
              if (t === !1)
                return !1;
              let n = parseInt(s + t, 8);
              if (Number.isNaN(n))
                return !1;
              b.push(n);
              break;
            }
            case "x": {
              let s = input.c, t = input.take(2);
              if (t === !1)
                return !1;
              let n = parseInt(s + t, 16);
              if (Number.isNaN(n))
                return !1;
              b.push(n);
              break;
            }
            case "u": {
              let s = input.c, t = input.take(4);
              if (t === !1)
                return !1;
              let n = parseInt(s + t, 16);
              if (Number.isNaN(n))
                return !1;
              let chunk = new Uint8Array(4);
              new DataView(chunk.buffer).setInt32(0, n, !0), b.push(chunk[0], chunk[1], chunk[2], chunk[3]);
              break;
            }
            case "U": {
              let s = input.c, t = input.take(8);
              if (t === !1)
                return !1;
              let tc = protoInt64.uEnc(s + t), chunk = new Uint8Array(8), view = new DataView(chunk.buffer);
              view.setInt32(0, tc.lo, !0), view.setInt32(4, tc.hi, !0), b.push(chunk[0], chunk[1], chunk[2], chunk[3], chunk[4], chunk[5], chunk[6], chunk[7]);
              break;
            }
          }
        break;
      default:
        b.push(input.c.charCodeAt(0));
    }
  return new Uint8Array(b);
}

// node_modules/@bufbuild/protobuf/dist/esm/reflect/nested-types.js
function* nestedTypes(desc) {
  switch (desc.kind) {
    case "file":
      for (let message of desc.messages)
        yield message, yield* nestedTypes(message);
      yield* desc.enums, yield* desc.services, yield* desc.extensions;
      break;
    case "message":
      for (let message of desc.nestedMessages)
        yield message, yield* nestedTypes(message);
      yield* desc.nestedEnums, yield* desc.nestedExtensions;
      break;
  }
}

// node_modules/@bufbuild/protobuf/dist/esm/registry.js
function createEmbeddedFileRegistry(fileDescriptorProto, resolve) {
  return buildFileRegistry([fileDescriptorProto, resolve]);
}
function buildFileRegistry(args, check) {
  let registry = createBaseRegistry();
  if (!args.length)
    return registry;
  if ("$typeName" in args[0] && args[0].$typeName == "google.protobuf.FileDescriptorSet") {
    for (let file of args[0].file)
      check?.(file), addFile(file, registry);
    return registry;
  }
  if ("$typeName" in args[0]) {
    let recurseDeps = function(file) {
      let deps = [];
      for (let protoFileName of file.dependency) {
        if (registry.getFile(protoFileName) != null || seen.has(protoFileName))
          continue;
        let dep = resolve(protoFileName);
        if (!dep)
          throw new Error(`Unable to resolve ${protoFileName}, imported by ${file.name}`);
        "kind" in dep ? registry.addFile(dep, !1, !0) : (seen.add(dep.name), deps.push(dep));
      }
      return deps.concat(...deps.map(recurseDeps));
    }, input = args[0], resolve = args[1], seen = /* @__PURE__ */ new Set();
    for (let file of [input, ...recurseDeps(input)].reverse())
      check?.(file), addFile(file, registry);
  } else
    for (let fileReg of args)
      for (let file of fileReg.files)
        registry.addFile(file);
  return registry;
}
function createBaseRegistry() {
  let types = /* @__PURE__ */ new Map(), extendees = /* @__PURE__ */ new Map(), files = /* @__PURE__ */ new Map();
  return {
    kind: "registry",
    types,
    extendees,
    [Symbol.iterator]() {
      return types.values();
    },
    get files() {
      return files.values();
    },
    addFile(file, skipTypes, withDeps) {
      if (files.set(file.proto.name, file), !skipTypes)
        for (let type of nestedTypes(file))
          this.add(type);
      if (withDeps)
        for (let f of file.dependencies)
          this.addFile(f, skipTypes, withDeps);
    },
    add(desc) {
      if (desc.kind == "extension") {
        let numberToExt = extendees.get(desc.extendee.typeName);
        numberToExt || extendees.set(
          desc.extendee.typeName,
          // biome-ignore lint/suspicious/noAssignInExpressions: no
          numberToExt = /* @__PURE__ */ new Map()
        ), numberToExt.set(desc.number, desc);
      }
      types.set(desc.typeName, desc);
    },
    get(typeName) {
      return types.get(typeName);
    },
    getFile(fileName) {
      return files.get(fileName);
    },
    getMessage(typeName) {
      let t = types.get(typeName);
      return t?.kind == "message" ? t : void 0;
    },
    getEnum(typeName) {
      let t = types.get(typeName);
      return t?.kind == "enum" ? t : void 0;
    },
    getExtension(typeName) {
      let t = types.get(typeName);
      return t?.kind == "extension" ? t : void 0;
    },
    getExtensionFor(extendee, no) {
      var _a;
      return (_a = extendees.get(extendee.typeName)) === null || _a === void 0 ? void 0 : _a.get(no);
    },
    getService(typeName) {
      let t = types.get(typeName);
      return t?.kind == "service" ? t : void 0;
    }
  };
}
var EDITION_PROTO22 = 998, EDITION_PROTO32 = 999, EDITION_UNSTABLE = 9999, TYPE_STRING = 9, TYPE_GROUP = 10, TYPE_MESSAGE = 11, TYPE_BYTES = 12, TYPE_ENUM = 14, LABEL_REPEATED = 3, LABEL_REQUIRED = 2, JS_STRING = 1, IDEMPOTENCY_UNKNOWN = 0, EXPLICIT = 1, IMPLICIT2 = 2, LEGACY_REQUIRED = 3, PACKED = 1, DELIMITED = 2, OPEN = 1, VERIFY = 2;
var maximumEdition = 1002, featureDefaults = {
  // EDITION_PROTO2
  998: {
    fieldPresence: 1,
    // EXPLICIT,
    enumType: 2,
    // CLOSED,
    repeatedFieldEncoding: 2,
    // EXPANDED,
    utf8Validation: 3,
    // NONE,
    messageEncoding: 1,
    // LENGTH_PREFIXED,
    jsonFormat: 2,
    // LEGACY_BEST_EFFORT,
    enforceNamingStyle: 2,
    // STYLE_LEGACY,
    defaultSymbolVisibility: 1,
    // EXPORT_ALL,
    enforceProtoLimits: 1
    // LEGACY_NO_EXPLICIT_LIMITS,
  },
  // EDITION_PROTO3
  999: {
    fieldPresence: 2,
    // IMPLICIT,
    enumType: 1,
    // OPEN,
    repeatedFieldEncoding: 1,
    // PACKED,
    utf8Validation: 2,
    // VERIFY,
    messageEncoding: 1,
    // LENGTH_PREFIXED,
    jsonFormat: 1,
    // ALLOW,
    enforceNamingStyle: 2,
    // STYLE_LEGACY,
    defaultSymbolVisibility: 1,
    // EXPORT_ALL,
    enforceProtoLimits: 1
    // LEGACY_NO_EXPLICIT_LIMITS,
  },
  // EDITION_2023
  1e3: {
    fieldPresence: 1,
    // EXPLICIT,
    enumType: 1,
    // OPEN,
    repeatedFieldEncoding: 1,
    // PACKED,
    utf8Validation: 2,
    // VERIFY,
    messageEncoding: 1,
    // LENGTH_PREFIXED,
    jsonFormat: 1,
    // ALLOW,
    enforceNamingStyle: 2,
    // STYLE_LEGACY,
    defaultSymbolVisibility: 1,
    // EXPORT_ALL,
    enforceProtoLimits: 1
    // LEGACY_NO_EXPLICIT_LIMITS,
  },
  // EDITION_2024
  1001: {
    fieldPresence: 1,
    // EXPLICIT,
    enumType: 1,
    // OPEN,
    repeatedFieldEncoding: 1,
    // PACKED,
    utf8Validation: 2,
    // VERIFY,
    messageEncoding: 1,
    // LENGTH_PREFIXED,
    jsonFormat: 1,
    // ALLOW,
    enforceNamingStyle: 1,
    // STYLE2024,
    defaultSymbolVisibility: 2,
    // EXPORT_TOP_LEVEL,
    enforceProtoLimits: 1
    // LEGACY_NO_EXPLICIT_LIMITS,
  },
  // EDITION_2026
  1002: {
    fieldPresence: 1,
    // EXPLICIT,
    enumType: 1,
    // OPEN,
    repeatedFieldEncoding: 1,
    // PACKED,
    utf8Validation: 2,
    // VERIFY,
    messageEncoding: 1,
    // LENGTH_PREFIXED,
    jsonFormat: 1,
    // ALLOW,
    enforceNamingStyle: 3,
    // STYLE2026,
    defaultSymbolVisibility: 4,
    // STRICT,
    enforceProtoLimits: 2
    // PROTO_LIMITS2026,
  }
};
function addFile(proto, reg) {
  var _a, _b;
  let file = {
    kind: "file",
    proto,
    deprecated: (_b = (_a = proto.options) === null || _a === void 0 ? void 0 : _a.deprecated) !== null && _b !== void 0 ? _b : !1,
    edition: getFileEdition(proto),
    name: proto.name.replace(/\.proto$/, ""),
    dependencies: findFileDependencies(proto, reg),
    enums: [],
    messages: [],
    extensions: [],
    services: [],
    toString() {
      return `file ${proto.name}`;
    }
  }, mapEntriesStore = /* @__PURE__ */ new Map(), mapEntries = {
    get(typeName) {
      return mapEntriesStore.get(typeName);
    },
    add(desc) {
      var _a2;
      assert(((_a2 = desc.proto.options) === null || _a2 === void 0 ? void 0 : _a2.mapEntry) === !0), mapEntriesStore.set(desc.typeName, desc);
    }
  };
  for (let enumProto of proto.enumType)
    addEnum(enumProto, file, void 0, reg);
  for (let messageProto of proto.messageType)
    addMessage(messageProto, file, void 0, reg, mapEntries);
  for (let serviceProto of proto.service)
    addService(serviceProto, file, reg);
  addExtensions(file, reg);
  for (let mapEntry of mapEntriesStore.values())
    addFields(mapEntry, reg, mapEntries);
  for (let message of file.messages)
    addFields(message, reg, mapEntries), addExtensions(message, reg);
  reg.addFile(file, !0);
}
function addExtensions(desc, reg) {
  switch (desc.kind) {
    case "file":
      for (let proto of desc.proto.extension) {
        let ext = newField(proto, desc, reg);
        desc.extensions.push(ext), reg.add(ext);
      }
      break;
    case "message":
      for (let proto of desc.proto.extension) {
        let ext = newField(proto, desc, reg);
        desc.nestedExtensions.push(ext), reg.add(ext);
      }
      for (let message of desc.nestedMessages)
        addExtensions(message, reg);
      break;
  }
}
function addFields(message, reg, mapEntries) {
  let allOneofs = message.proto.oneofDecl.map((proto) => newOneof(proto, message)), oneofsSeen = /* @__PURE__ */ new Set();
  for (let proto of message.proto.field) {
    let oneof = findOneof(proto, allOneofs), field = newField(proto, message, reg, oneof, mapEntries);
    message.fields.push(field), message.field[field.localName] = field, oneof === void 0 ? message.members.push(field) : (oneof.fields.push(field), oneofsSeen.has(oneof) || (oneofsSeen.add(oneof), message.members.push(oneof)));
  }
  for (let oneof of allOneofs.filter((o) => oneofsSeen.has(o)))
    message.oneofs.push(oneof);
  for (let child of message.nestedMessages)
    addFields(child, reg, mapEntries);
}
function addEnum(proto, file, parent, reg) {
  var _a, _b, _c, _d, _e, _f, _g, _h, _j;
  let sharedPrefix = findEnumSharedPrefix(proto.name, proto.value), desc = {
    kind: "enum",
    proto,
    deprecated: (_b = (_a = proto.options) === null || _a === void 0 ? void 0 : _a.deprecated) !== null && _b !== void 0 ? _b : !1,
    file,
    parent,
    open: !0,
    name: proto.name,
    typeName: makeTypeName(proto, parent, file),
    value: {},
    values: [],
    sharedPrefix,
    toString() {
      return `enum ${this.typeName}`;
    }
  };
  desc.open = isEnumOpen(desc), reg.add(desc);
  for (let p of proto.value) {
    let name = p.name, value = {
      kind: "enum_value",
      proto: p,
      deprecated: (_d = (_c = p.options) === null || _c === void 0 ? void 0 : _c.deprecated) !== null && _d !== void 0 ? _d : !1,
      parent: desc,
      name,
      localName: safeObjectProperty(sharedPrefix == null ? name : name.substring(sharedPrefix.length)),
      number: p.number,
      jsonName: (_e = findEnumValueJsonName(p)) !== null && _e !== void 0 ? _e : name,
      toString() {
        return `enum value ${desc.typeName}.${name}`;
      }
    };
    desc.values.push(value), (_f = (_h = desc.value)[_j = p.number]) !== null && _f !== void 0 || (_h[_j] = value);
  }
  ((_g = parent?.nestedEnums) !== null && _g !== void 0 ? _g : file.enums).push(desc);
}
function addMessage(proto, file, parent, reg, mapEntries) {
  var _a, _b, _c, _d;
  let desc = {
    kind: "message",
    proto,
    deprecated: (_b = (_a = proto.options) === null || _a === void 0 ? void 0 : _a.deprecated) !== null && _b !== void 0 ? _b : !1,
    file,
    parent,
    name: proto.name,
    typeName: makeTypeName(proto, parent, file),
    fields: [],
    field: {},
    oneofs: [],
    members: [],
    nestedEnums: [],
    nestedMessages: [],
    nestedExtensions: [],
    toString() {
      return `message ${this.typeName}`;
    }
  };
  ((_c = proto.options) === null || _c === void 0 ? void 0 : _c.mapEntry) === !0 ? mapEntries.add(desc) : (((_d = parent?.nestedMessages) !== null && _d !== void 0 ? _d : file.messages).push(desc), reg.add(desc));
  for (let enumProto of proto.enumType)
    addEnum(enumProto, file, desc, reg);
  for (let messageProto of proto.nestedType)
    addMessage(messageProto, file, desc, reg, mapEntries);
}
function addService(proto, file, reg) {
  var _a, _b;
  let desc = {
    kind: "service",
    proto,
    deprecated: (_b = (_a = proto.options) === null || _a === void 0 ? void 0 : _a.deprecated) !== null && _b !== void 0 ? _b : !1,
    file,
    name: proto.name,
    typeName: makeTypeName(proto, void 0, file),
    methods: [],
    method: {},
    toString() {
      return `service ${this.typeName}`;
    }
  };
  file.services.push(desc), reg.add(desc);
  for (let methodProto of proto.method) {
    let method = newMethod(methodProto, desc, reg);
    desc.methods.push(method), desc.method[method.localName] = method;
  }
}
function newMethod(proto, parent, reg) {
  var _a, _b, _c, _d;
  let methodKind;
  proto.clientStreaming && proto.serverStreaming ? methodKind = "bidi_streaming" : proto.clientStreaming ? methodKind = "client_streaming" : proto.serverStreaming ? methodKind = "server_streaming" : methodKind = "unary";
  let input = reg.getMessage(trimLeadingDot(proto.inputType)), output = reg.getMessage(trimLeadingDot(proto.outputType));
  assert(input, `invalid MethodDescriptorProto: input_type ${proto.inputType} not found`), assert(output, `invalid MethodDescriptorProto: output_type ${proto.inputType} not found`);
  let name = proto.name;
  return {
    kind: "rpc",
    proto,
    deprecated: (_b = (_a = proto.options) === null || _a === void 0 ? void 0 : _a.deprecated) !== null && _b !== void 0 ? _b : !1,
    parent,
    name,
    localName: safeObjectProperty(name.length ? safeObjectProperty(name[0].toLowerCase() + name.substring(1)) : name),
    methodKind,
    input,
    output,
    idempotency: (_d = (_c = proto.options) === null || _c === void 0 ? void 0 : _c.idempotencyLevel) !== null && _d !== void 0 ? _d : IDEMPOTENCY_UNKNOWN,
    toString() {
      return `rpc ${parent.typeName}.${name}`;
    }
  };
}
function newOneof(proto, parent) {
  return {
    kind: "oneof",
    proto,
    deprecated: !1,
    parent,
    fields: [],
    name: proto.name,
    localName: safeObjectProperty(protoCamelCase(proto.name)),
    toString() {
      return `oneof ${parent.typeName}.${this.name}`;
    }
  };
}
function newField(proto, parentOrFile, reg, oneof, mapEntries) {
  var _a, _b, _c;
  let isExtension = mapEntries === void 0, field = {
    kind: "field",
    proto,
    deprecated: (_b = (_a = proto.options) === null || _a === void 0 ? void 0 : _a.deprecated) !== null && _b !== void 0 ? _b : !1,
    name: proto.name,
    number: proto.number,
    scalar: void 0,
    message: void 0,
    enum: void 0,
    presence: getFieldPresence(proto, oneof, isExtension, parentOrFile),
    utf8Validation: isUtf8Validated(proto, parentOrFile),
    listKind: void 0,
    mapKind: void 0,
    mapKey: void 0,
    delimitedEncoding: void 0,
    packed: void 0,
    longAsString: !1,
    getDefaultValue: void 0
  }, toStr;
  if (isExtension) {
    let file = parentOrFile.kind == "file" ? parentOrFile : parentOrFile.file, parent = parentOrFile.kind == "file" ? void 0 : parentOrFile, typeName = makeTypeName(proto, parent, file);
    field.kind = "extension", field.file = file, field.parent = parent, field.oneof = void 0, field.typeName = typeName, field.jsonName = `[${typeName}]`, toStr = () => `extension ${typeName}`;
    let extendee = reg.getMessage(trimLeadingDot(proto.extendee));
    assert(extendee, `invalid FieldDescriptorProto: extendee ${proto.extendee} not found`), field.extendee = extendee;
  } else {
    let parent = parentOrFile;
    assert(parent.kind == "message"), field.parent = parent, field.oneof = oneof, field.localName = oneof ? protoCamelCase(proto.name) : safeObjectProperty(protoCamelCase(proto.name)), field.jsonName = proto.jsonName, toStr = () => `field ${parent.typeName}.${proto.name}`;
  }
  Object.defineProperty(field, "toString", {
    value: toStr,
    writable: !0,
    enumerable: !0,
    configurable: !0
  });
  let label = proto.label, type = proto.type, jstype = (_c = proto.options) === null || _c === void 0 ? void 0 : _c.jstype;
  if (label === LABEL_REPEATED) {
    let mapEntry = type == TYPE_MESSAGE ? mapEntries?.get(trimLeadingDot(proto.typeName)) : void 0;
    if (mapEntry) {
      field.fieldKind = "map";
      let { key: key2, value } = findMapEntryFields(mapEntry);
      return field.mapKey = key2.scalar, field.mapKind = value.fieldKind, field.message = value.message, field.delimitedEncoding = !1, field.enum = value.enum, field.scalar = value.scalar, field;
    }
    switch (field.fieldKind = "list", type) {
      case TYPE_MESSAGE:
      case TYPE_GROUP:
        field.listKind = "message", field.message = reg.getMessage(trimLeadingDot(proto.typeName)), assert(field.message), field.delimitedEncoding = isDelimitedEncoding(proto, parentOrFile);
        break;
      case TYPE_ENUM:
        field.listKind = "enum", field.enum = reg.getEnum(trimLeadingDot(proto.typeName)), assert(field.enum);
        break;
      default:
        field.listKind = "scalar", field.scalar = type, field.longAsString = jstype == JS_STRING;
        break;
    }
    return field.packed = isPackedField(proto, parentOrFile), field;
  }
  switch (type) {
    case TYPE_MESSAGE:
    case TYPE_GROUP:
      field.fieldKind = "message", field.message = reg.getMessage(trimLeadingDot(proto.typeName)), assert(field.message, `invalid FieldDescriptorProto: type_name ${proto.typeName} not found`), field.delimitedEncoding = isDelimitedEncoding(proto, parentOrFile), field.getDefaultValue = () => {
      };
      break;
    case TYPE_ENUM: {
      let enumeration = reg.getEnum(trimLeadingDot(proto.typeName));
      assert(enumeration !== void 0, `invalid FieldDescriptorProto: type_name ${proto.typeName} not found`), field.fieldKind = "enum", field.enum = reg.getEnum(trimLeadingDot(proto.typeName)), field.getDefaultValue = () => unsafeIsSetExplicit(proto, "defaultValue") ? parseTextFormatEnumValue(enumeration, proto.defaultValue) : void 0;
      break;
    }
    default: {
      field.fieldKind = "scalar", field.scalar = type, field.longAsString = jstype == JS_STRING, field.getDefaultValue = () => unsafeIsSetExplicit(proto, "defaultValue") ? parseTextFormatScalarValue(type, proto.defaultValue) : void 0;
      break;
    }
  }
  return field;
}
function getFileEdition(proto) {
  switch (proto.syntax) {
    case "":
    case "proto2":
      return EDITION_PROTO22;
    case "proto3":
      return EDITION_PROTO32;
    case "editions":
      if (proto.edition === EDITION_UNSTABLE)
        return maximumEdition;
      if (proto.edition in featureDefaults)
        return proto.edition;
      throw new Error(`${proto.name}: unsupported edition`);
    default:
      throw new Error(`${proto.name}: unsupported syntax "${proto.syntax}"`);
  }
}
function findFileDependencies(proto, reg) {
  return proto.dependency.map((wantName) => {
    let dep = reg.getFile(wantName);
    if (!dep)
      throw new Error(`Cannot find ${wantName}, imported by ${proto.name}`);
    return dep;
  });
}
function findEnumSharedPrefix(enumName, values) {
  let prefix = camelToSnakeCase(enumName) + "_";
  for (let value of values) {
    if (!value.name.toLowerCase().startsWith(prefix))
      return;
    let shortName = value.name.substring(prefix.length);
    if (shortName.length == 0 || /^\d/.test(shortName))
      return;
  }
  return prefix;
}
function findEnumValueJsonName(proto) {
  var _a, _b;
  let jsonName;
  for (let uf of (_b = (_a = proto.options) === null || _a === void 0 ? void 0 : _a.$unknown) !== null && _b !== void 0 ? _b : []) {
    if (uf.no !== 998 || uf.wireType !== WireType.LengthDelimited)
      continue;
    let reader = new BinaryReader(new BinaryReader(uf.data).bytes());
    for (; reader.pos < reader.len; ) {
      let [no, wireType] = reader.tag();
      no === 1 && wireType === WireType.LengthDelimited ? jsonName = reader.string() : reader.skip(wireType, no);
    }
  }
  return jsonName;
}
function camelToSnakeCase(camel) {
  return (camel.substring(0, 1) + camel.substring(1).replace(/[A-Z]/g, (c) => "_" + c)).toLowerCase();
}
function makeTypeName(proto, parent, file) {
  let typeName;
  return parent ? typeName = `${parent.typeName}.${proto.name}` : file.proto.package.length > 0 ? typeName = `${file.proto.package}.${proto.name}` : typeName = `${proto.name}`, typeName;
}
function trimLeadingDot(typeName) {
  return typeName.startsWith(".") ? typeName.substring(1) : typeName;
}
function findOneof(proto, allOneofs) {
  if (!unsafeIsSetExplicit(proto, "oneofIndex") || proto.proto3Optional)
    return;
  let oneof = allOneofs[proto.oneofIndex];
  return assert(oneof, `invalid FieldDescriptorProto: oneof #${proto.oneofIndex} for field #${proto.number} not found`), oneof;
}
function getFieldPresence(proto, oneof, isExtension, parent) {
  if (proto.label == LABEL_REQUIRED)
    return LEGACY_REQUIRED;
  if (proto.label == LABEL_REPEATED)
    return IMPLICIT2;
  if (oneof || proto.proto3Optional || isExtension)
    return EXPLICIT;
  let resolved = resolveFeature("fieldPresence", { proto, parent });
  return resolved == IMPLICIT2 && (proto.type == TYPE_MESSAGE || proto.type == TYPE_GROUP) ? EXPLICIT : resolved;
}
function isPackedField(proto, parent) {
  if (proto.label != LABEL_REPEATED)
    return !1;
  switch (proto.type) {
    case TYPE_STRING:
    case TYPE_BYTES:
    case TYPE_GROUP:
    case TYPE_MESSAGE:
      return !1;
  }
  let o = proto.options;
  return o && unsafeIsSetExplicit(o, "packed") ? o.packed : PACKED == resolveFeature("repeatedFieldEncoding", {
    proto,
    parent
  });
}
function findMapEntryFields(mapEntry) {
  let key2 = mapEntry.fields.find((f) => f.number === 1), value = mapEntry.fields.find((f) => f.number === 2);
  return assert(key2 && key2.fieldKind == "scalar" && key2.scalar != ScalarType.BYTES && key2.scalar != ScalarType.FLOAT && key2.scalar != ScalarType.DOUBLE && value && value.fieldKind != "list" && value.fieldKind != "map"), { key: key2, value };
}
function isEnumOpen(desc) {
  var _a;
  return OPEN == resolveFeature("enumType", {
    proto: desc.proto,
    parent: (_a = desc.parent) !== null && _a !== void 0 ? _a : desc.file
  });
}
function isDelimitedEncoding(proto, parent) {
  return proto.type == TYPE_GROUP ? !0 : DELIMITED == resolveFeature("messageEncoding", {
    proto,
    parent
  });
}
function isUtf8Validated(proto, parent) {
  return VERIFY == resolveFeature("utf8Validation", {
    proto,
    parent
  });
}
function resolveFeature(name, ref) {
  var _a, _b;
  let featureSet = (_a = ref.proto.options) === null || _a === void 0 ? void 0 : _a.features;
  if (featureSet) {
    let val = featureSet[name];
    if (val != 0)
      return val;
  }
  if ("kind" in ref) {
    if (ref.kind == "message")
      return resolveFeature(name, (_b = ref.parent) !== null && _b !== void 0 ? _b : ref.file);
    let editionDefaults = featureDefaults[ref.edition];
    if (!editionDefaults)
      throw new Error(`feature default for edition ${ref.edition} not found`);
    return editionDefaults[name];
  }
  return resolveFeature(name, ref.parent);
}
function assert(condition, msg) {
  if (!condition)
    throw new Error(msg);
}

// node_modules/@bufbuild/protobuf/dist/esm/codegenv2/boot.js
function boot(boot2) {
  let root = bootFileDescriptorProto(boot2);
  return root.messageType.forEach(restoreJsonNames), createEmbeddedFileRegistry(root, () => {
  }).getFile(root.name);
}
function bootFileDescriptorProto(init) {
  return Object.assign(/* @__PURE__ */ Object.create({
    syntax: "",
    edition: 0
  }), Object.assign(Object.assign({ $typeName: "google.protobuf.FileDescriptorProto", dependency: [], publicDependency: [], weakDependency: [], optionDependency: [], service: [], extension: [] }, init), { messageType: init.messageType.map(bootDescriptorProto), enumType: init.enumType.map(bootEnumDescriptorProto) }));
}
function bootDescriptorProto(init) {
  var _a, _b, _c, _d, _e, _f, _g, _h;
  return Object.assign(/* @__PURE__ */ Object.create({
    visibility: 0
  }), {
    $typeName: "google.protobuf.DescriptorProto",
    name: init.name,
    field: (_b = (_a = init.field) === null || _a === void 0 ? void 0 : _a.map(bootFieldDescriptorProto)) !== null && _b !== void 0 ? _b : [],
    extension: [],
    nestedType: (_d = (_c = init.nestedType) === null || _c === void 0 ? void 0 : _c.map(bootDescriptorProto)) !== null && _d !== void 0 ? _d : [],
    enumType: (_f = (_e = init.enumType) === null || _e === void 0 ? void 0 : _e.map(bootEnumDescriptorProto)) !== null && _f !== void 0 ? _f : [],
    extensionRange: (_h = (_g = init.extensionRange) === null || _g === void 0 ? void 0 : _g.map((e) => Object.assign({ $typeName: "google.protobuf.DescriptorProto.ExtensionRange" }, e))) !== null && _h !== void 0 ? _h : [],
    oneofDecl: [],
    reservedRange: [],
    reservedName: []
  });
}
function bootFieldDescriptorProto(init) {
  return Object.assign(/* @__PURE__ */ Object.create({
    label: 1,
    typeName: "",
    extendee: "",
    defaultValue: "",
    oneofIndex: 0,
    jsonName: "",
    proto3Optional: !1
  }), Object.assign(Object.assign({ $typeName: "google.protobuf.FieldDescriptorProto" }, init), { options: init.options ? bootFieldOptions(init.options) : void 0 }));
}
function bootFieldOptions(init) {
  var _a, _b, _c;
  return Object.assign(/* @__PURE__ */ Object.create({
    ctype: 0,
    packed: !1,
    jstype: 0,
    lazy: !1,
    unverifiedLazy: !1,
    deprecated: !1,
    weak: !1,
    debugRedact: !1,
    retention: 0
  }), Object.assign(Object.assign({ $typeName: "google.protobuf.FieldOptions" }, init), { targets: (_a = init.targets) !== null && _a !== void 0 ? _a : [], editionDefaults: (_c = (_b = init.editionDefaults) === null || _b === void 0 ? void 0 : _b.map((e) => Object.assign({ $typeName: "google.protobuf.FieldOptions.EditionDefault" }, e))) !== null && _c !== void 0 ? _c : [], uninterpretedOption: [] }));
}
function bootEnumDescriptorProto(init) {
  return Object.assign(/* @__PURE__ */ Object.create({
    visibility: 0
  }), {
    $typeName: "google.protobuf.EnumDescriptorProto",
    name: init.name,
    reservedName: [],
    reservedRange: [],
    value: init.value.map((e) => Object.assign({ $typeName: "google.protobuf.EnumValueDescriptorProto" }, e))
  });
}

// node_modules/@bufbuild/protobuf/dist/esm/codegenv2/message.js
function messageDesc(file, path, ...paths) {
  return paths.reduce((acc, cur) => acc.nestedMessages[cur], file.messages[path]);
}

// node_modules/@bufbuild/protobuf/dist/esm/wkt/google/protobuf/descriptor_pb.js
var file_google_protobuf_descriptor = /* @__PURE__ */ boot({ name: "google/protobuf/descriptor.proto", package: "google.protobuf", messageType: [{ name: "FileDescriptorSet", field: [{ name: "file", number: 1, type: 11, label: 3, typeName: ".google.protobuf.FileDescriptorProto" }], extensionRange: [{ start: 536e6, end: 536000001 }] }, { name: "FileDescriptorProto", field: [{ name: "name", number: 1, type: 9, label: 1 }, { name: "package", number: 2, type: 9, label: 1 }, { name: "dependency", number: 3, type: 9, label: 3 }, { name: "public_dependency", number: 10, type: 5, label: 3 }, { name: "weak_dependency", number: 11, type: 5, label: 3 }, { name: "option_dependency", number: 15, type: 9, label: 3 }, { name: "message_type", number: 4, type: 11, label: 3, typeName: ".google.protobuf.DescriptorProto" }, { name: "enum_type", number: 5, type: 11, label: 3, typeName: ".google.protobuf.EnumDescriptorProto" }, { name: "service", number: 6, type: 11, label: 3, typeName: ".google.protobuf.ServiceDescriptorProto" }, { name: "extension", number: 7, type: 11, label: 3, typeName: ".google.protobuf.FieldDescriptorProto" }, { name: "options", number: 8, type: 11, label: 1, typeName: ".google.protobuf.FileOptions" }, { name: "source_code_info", number: 9, type: 11, label: 1, typeName: ".google.protobuf.SourceCodeInfo" }, { name: "syntax", number: 12, type: 9, label: 1 }, { name: "edition", number: 14, type: 14, label: 1, typeName: ".google.protobuf.Edition" }] }, { name: "DescriptorProto", field: [{ name: "name", number: 1, type: 9, label: 1 }, { name: "field", number: 2, type: 11, label: 3, typeName: ".google.protobuf.FieldDescriptorProto" }, { name: "extension", number: 6, type: 11, label: 3, typeName: ".google.protobuf.FieldDescriptorProto" }, { name: "nested_type", number: 3, type: 11, label: 3, typeName: ".google.protobuf.DescriptorProto" }, { name: "enum_type", number: 4, type: 11, label: 3, typeName: ".google.protobuf.EnumDescriptorProto" }, { name: "extension_range", number: 5, type: 11, label: 3, typeName: ".google.protobuf.DescriptorProto.ExtensionRange" }, { name: "oneof_decl", number: 8, type: 11, label: 3, typeName: ".google.protobuf.OneofDescriptorProto" }, { name: "options", number: 7, type: 11, label: 1, typeName: ".google.protobuf.MessageOptions" }, { name: "reserved_range", number: 9, type: 11, label: 3, typeName: ".google.protobuf.DescriptorProto.ReservedRange" }, { name: "reserved_name", number: 10, type: 9, label: 3 }, { name: "visibility", number: 11, type: 14, label: 1, typeName: ".google.protobuf.SymbolVisibility" }], nestedType: [{ name: "ExtensionRange", field: [{ name: "start", number: 1, type: 5, label: 1 }, { name: "end", number: 2, type: 5, label: 1 }, { name: "options", number: 3, type: 11, label: 1, typeName: ".google.protobuf.ExtensionRangeOptions" }] }, { name: "ReservedRange", field: [{ name: "start", number: 1, type: 5, label: 1 }, { name: "end", number: 2, type: 5, label: 1 }] }] }, { name: "ExtensionRangeOptions", field: [{ name: "uninterpreted_option", number: 999, type: 11, label: 3, typeName: ".google.protobuf.UninterpretedOption" }, { name: "declaration", number: 2, type: 11, label: 3, typeName: ".google.protobuf.ExtensionRangeOptions.Declaration", options: { retention: 2 } }, { name: "features", number: 50, type: 11, label: 1, typeName: ".google.protobuf.FeatureSet" }, { name: "verification", number: 3, type: 14, label: 1, typeName: ".google.protobuf.ExtensionRangeOptions.VerificationState", defaultValue: "UNVERIFIED", options: { retention: 2 } }], nestedType: [{ name: "Declaration", field: [{ name: "number", number: 1, type: 5, label: 1 }, { name: "full_name", number: 2, type: 9, label: 1 }, { name: "type", number: 3, type: 9, label: 1 }, { name: "reserved", number: 5, type: 8, label: 1 }, { name: "repeated", number: 6, type: 8, label: 1 }] }], enumType: [{ name: "VerificationState", value: [{ name: "DECLARATION", number: 0 }, { name: "UNVERIFIED", number: 1 }] }], extensionRange: [{ start: 990, end: 999 }, { start: 1e3, end: 536870912 }] }, { name: "FieldDescriptorProto", field: [{ name: "name", number: 1, type: 9, label: 1 }, { name: "number", number: 3, type: 5, label: 1 }, { name: "label", number: 4, type: 14, label: 1, typeName: ".google.protobuf.FieldDescriptorProto.Label" }, { name: "type", number: 5, type: 14, label: 1, typeName: ".google.protobuf.FieldDescriptorProto.Type" }, { name: "type_name", number: 6, type: 9, label: 1 }, { name: "extendee", number: 2, type: 9, label: 1 }, { name: "default_value", number: 7, type: 9, label: 1 }, { name: "oneof_index", number: 9, type: 5, label: 1 }, { name: "json_name", number: 10, type: 9, label: 1 }, { name: "options", number: 8, type: 11, label: 1, typeName: ".google.protobuf.FieldOptions" }, { name: "proto3_optional", number: 17, type: 8, label: 1 }], enumType: [{ name: "Type", value: [{ name: "TYPE_DOUBLE", number: 1 }, { name: "TYPE_FLOAT", number: 2 }, { name: "TYPE_INT64", number: 3 }, { name: "TYPE_UINT64", number: 4 }, { name: "TYPE_INT32", number: 5 }, { name: "TYPE_FIXED64", number: 6 }, { name: "TYPE_FIXED32", number: 7 }, { name: "TYPE_BOOL", number: 8 }, { name: "TYPE_STRING", number: 9 }, { name: "TYPE_GROUP", number: 10 }, { name: "TYPE_MESSAGE", number: 11 }, { name: "TYPE_BYTES", number: 12 }, { name: "TYPE_UINT32", number: 13 }, { name: "TYPE_ENUM", number: 14 }, { name: "TYPE_SFIXED32", number: 15 }, { name: "TYPE_SFIXED64", number: 16 }, { name: "TYPE_SINT32", number: 17 }, { name: "TYPE_SINT64", number: 18 }] }, { name: "Label", value: [{ name: "LABEL_OPTIONAL", number: 1 }, { name: "LABEL_REPEATED", number: 3 }, { name: "LABEL_REQUIRED", number: 2 }] }] }, { name: "OneofDescriptorProto", field: [{ name: "name", number: 1, type: 9, label: 1 }, { name: "options", number: 2, type: 11, label: 1, typeName: ".google.protobuf.OneofOptions" }] }, { name: "EnumDescriptorProto", field: [{ name: "name", number: 1, type: 9, label: 1 }, { name: "value", number: 2, type: 11, label: 3, typeName: ".google.protobuf.EnumValueDescriptorProto" }, { name: "options", number: 3, type: 11, label: 1, typeName: ".google.protobuf.EnumOptions" }, { name: "reserved_range", number: 4, type: 11, label: 3, typeName: ".google.protobuf.EnumDescriptorProto.EnumReservedRange" }, { name: "reserved_name", number: 5, type: 9, label: 3 }, { name: "visibility", number: 6, type: 14, label: 1, typeName: ".google.protobuf.SymbolVisibility" }], nestedType: [{ name: "EnumReservedRange", field: [{ name: "start", number: 1, type: 5, label: 1 }, { name: "end", number: 2, type: 5, label: 1 }] }] }, { name: "EnumValueDescriptorProto", field: [{ name: "name", number: 1, type: 9, label: 1 }, { name: "number", number: 2, type: 5, label: 1 }, { name: "options", number: 3, type: 11, label: 1, typeName: ".google.protobuf.EnumValueOptions" }] }, { name: "ServiceDescriptorProto", field: [{ name: "name", number: 1, type: 9, label: 1 }, { name: "method", number: 2, type: 11, label: 3, typeName: ".google.protobuf.MethodDescriptorProto" }, { name: "options", number: 3, type: 11, label: 1, typeName: ".google.protobuf.ServiceOptions" }] }, { name: "MethodDescriptorProto", field: [{ name: "name", number: 1, type: 9, label: 1 }, { name: "input_type", number: 2, type: 9, label: 1 }, { name: "output_type", number: 3, type: 9, label: 1 }, { name: "options", number: 4, type: 11, label: 1, typeName: ".google.protobuf.MethodOptions" }, { name: "client_streaming", number: 5, type: 8, label: 1, defaultValue: "false" }, { name: "server_streaming", number: 6, type: 8, label: 1, defaultValue: "false" }] }, { name: "FileOptions", field: [{ name: "java_package", number: 1, type: 9, label: 1 }, { name: "java_outer_classname", number: 8, type: 9, label: 1 }, { name: "java_multiple_files", number: 10, type: 8, label: 1, defaultValue: "false", options: {} }, { name: "java_generate_equals_and_hash", number: 20, type: 8, label: 1, options: { deprecated: !0 } }, { name: "java_string_check_utf8", number: 27, type: 8, label: 1, defaultValue: "false" }, { name: "optimize_for", number: 9, type: 14, label: 1, typeName: ".google.protobuf.FileOptions.OptimizeMode", defaultValue: "SPEED" }, { name: "go_package", number: 11, type: 9, label: 1 }, { name: "cc_generic_services", number: 16, type: 8, label: 1, defaultValue: "false" }, { name: "java_generic_services", number: 17, type: 8, label: 1, defaultValue: "false" }, { name: "py_generic_services", number: 18, type: 8, label: 1, defaultValue: "false" }, { name: "deprecated", number: 23, type: 8, label: 1, defaultValue: "false" }, { name: "cc_enable_arenas", number: 31, type: 8, label: 1, defaultValue: "true", options: {} }, { name: "objc_class_prefix", number: 36, type: 9, label: 1 }, { name: "csharp_namespace", number: 37, type: 9, label: 1 }, { name: "swift_prefix", number: 39, type: 9, label: 1 }, { name: "php_class_prefix", number: 40, type: 9, label: 1 }, { name: "php_namespace", number: 41, type: 9, label: 1 }, { name: "php_metadata_namespace", number: 44, type: 9, label: 1 }, { name: "ruby_package", number: 45, type: 9, label: 1 }, { name: "features", number: 50, type: 11, label: 1, typeName: ".google.protobuf.FeatureSet" }, { name: "uninterpreted_option", number: 999, type: 11, label: 3, typeName: ".google.protobuf.UninterpretedOption" }], enumType: [{ name: "OptimizeMode", value: [{ name: "SPEED", number: 1 }, { name: "CODE_SIZE", number: 2 }, { name: "LITE_RUNTIME", number: 3 }] }], extensionRange: [{ start: 990, end: 999 }, { start: 1e3, end: 536870912 }] }, { name: "MessageOptions", field: [{ name: "message_set_wire_format", number: 1, type: 8, label: 1, defaultValue: "false" }, { name: "no_standard_descriptor_accessor", number: 2, type: 8, label: 1, defaultValue: "false" }, { name: "deprecated", number: 3, type: 8, label: 1, defaultValue: "false" }, { name: "map_entry", number: 7, type: 8, label: 1 }, { name: "deprecated_legacy_json_field_conflicts", number: 11, type: 8, label: 1, options: { deprecated: !0 } }, { name: "features", number: 12, type: 11, label: 1, typeName: ".google.protobuf.FeatureSet" }, { name: "uninterpreted_option", number: 999, type: 11, label: 3, typeName: ".google.protobuf.UninterpretedOption" }], extensionRange: [{ start: 990, end: 999 }, { start: 1e3, end: 536870912 }] }, { name: "FieldOptions", field: [{ name: "ctype", number: 1, type: 14, label: 1, typeName: ".google.protobuf.FieldOptions.CType", defaultValue: "STRING" }, { name: "packed", number: 2, type: 8, label: 1 }, { name: "jstype", number: 6, type: 14, label: 1, typeName: ".google.protobuf.FieldOptions.JSType", defaultValue: "JS_NORMAL" }, { name: "lazy", number: 5, type: 8, label: 1, defaultValue: "false" }, { name: "unverified_lazy", number: 15, type: 8, label: 1, defaultValue: "false" }, { name: "deprecated", number: 3, type: 8, label: 1, defaultValue: "false" }, { name: "weak", number: 10, type: 8, label: 1, defaultValue: "false", options: { deprecated: !0 } }, { name: "debug_redact", number: 16, type: 8, label: 1, defaultValue: "false" }, { name: "retention", number: 17, type: 14, label: 1, typeName: ".google.protobuf.FieldOptions.OptionRetention" }, { name: "targets", number: 19, type: 14, label: 3, typeName: ".google.protobuf.FieldOptions.OptionTargetType" }, { name: "edition_defaults", number: 20, type: 11, label: 3, typeName: ".google.protobuf.FieldOptions.EditionDefault" }, { name: "features", number: 21, type: 11, label: 1, typeName: ".google.protobuf.FeatureSet" }, { name: "feature_support", number: 22, type: 11, label: 1, typeName: ".google.protobuf.FieldOptions.FeatureSupport" }, { name: "uninterpreted_option", number: 999, type: 11, label: 3, typeName: ".google.protobuf.UninterpretedOption" }], nestedType: [{ name: "EditionDefault", field: [{ name: "edition", number: 3, type: 14, label: 1, typeName: ".google.protobuf.Edition" }, { name: "value", number: 2, type: 9, label: 1 }] }, { name: "FeatureSupport", field: [{ name: "edition_introduced", number: 1, type: 14, label: 1, typeName: ".google.protobuf.Edition" }, { name: "edition_deprecated", number: 2, type: 14, label: 1, typeName: ".google.protobuf.Edition" }, { name: "deprecation_warning", number: 3, type: 9, label: 1 }, { name: "edition_removed", number: 4, type: 14, label: 1, typeName: ".google.protobuf.Edition" }, { name: "removal_error", number: 5, type: 9, label: 1 }] }], enumType: [{ name: "CType", value: [{ name: "STRING", number: 0 }, { name: "CORD", number: 1 }, { name: "STRING_PIECE", number: 2 }] }, { name: "JSType", value: [{ name: "JS_NORMAL", number: 0 }, { name: "JS_STRING", number: 1 }, { name: "JS_NUMBER", number: 2 }] }, { name: "OptionRetention", value: [{ name: "RETENTION_UNKNOWN", number: 0 }, { name: "RETENTION_RUNTIME", number: 1 }, { name: "RETENTION_SOURCE", number: 2 }] }, { name: "OptionTargetType", value: [{ name: "TARGET_TYPE_UNKNOWN", number: 0 }, { name: "TARGET_TYPE_FILE", number: 1 }, { name: "TARGET_TYPE_EXTENSION_RANGE", number: 2 }, { name: "TARGET_TYPE_MESSAGE", number: 3 }, { name: "TARGET_TYPE_FIELD", number: 4 }, { name: "TARGET_TYPE_ONEOF", number: 5 }, { name: "TARGET_TYPE_ENUM", number: 6 }, { name: "TARGET_TYPE_ENUM_ENTRY", number: 7 }, { name: "TARGET_TYPE_SERVICE", number: 8 }, { name: "TARGET_TYPE_METHOD", number: 9 }] }], extensionRange: [{ start: 990, end: 999 }, { start: 1e3, end: 536870912 }] }, { name: "OneofOptions", field: [{ name: "features", number: 1, type: 11, label: 1, typeName: ".google.protobuf.FeatureSet" }, { name: "uninterpreted_option", number: 999, type: 11, label: 3, typeName: ".google.protobuf.UninterpretedOption" }], extensionRange: [{ start: 990, end: 999 }, { start: 1e3, end: 536870912 }] }, { name: "EnumOptions", field: [{ name: "allow_alias", number: 2, type: 8, label: 1 }, { name: "deprecated", number: 3, type: 8, label: 1, defaultValue: "false" }, { name: "deprecated_legacy_json_field_conflicts", number: 6, type: 8, label: 1, options: { deprecated: !0 } }, { name: "features", number: 7, type: 11, label: 1, typeName: ".google.protobuf.FeatureSet" }, { name: "uninterpreted_option", number: 999, type: 11, label: 3, typeName: ".google.protobuf.UninterpretedOption" }], extensionRange: [{ start: 990, end: 999 }, { start: 1e3, end: 536870912 }] }, { name: "EnumValueOptions", field: [{ name: "deprecated", number: 1, type: 8, label: 1, defaultValue: "false" }, { name: "features", number: 2, type: 11, label: 1, typeName: ".google.protobuf.FeatureSet" }, { name: "debug_redact", number: 3, type: 8, label: 1, defaultValue: "false" }, { name: "feature_support", number: 4, type: 11, label: 1, typeName: ".google.protobuf.FieldOptions.FeatureSupport" }, { name: "uninterpreted_option", number: 999, type: 11, label: 3, typeName: ".google.protobuf.UninterpretedOption" }], extensionRange: [{ start: 990, end: 999 }, { start: 1e3, end: 536870912 }] }, { name: "ServiceOptions", field: [{ name: "features", number: 34, type: 11, label: 1, typeName: ".google.protobuf.FeatureSet" }, { name: "deprecated", number: 33, type: 8, label: 1, defaultValue: "false" }, { name: "uninterpreted_option", number: 999, type: 11, label: 3, typeName: ".google.protobuf.UninterpretedOption" }], extensionRange: [{ start: 990, end: 999 }, { start: 1e3, end: 536870912 }] }, { name: "MethodOptions", field: [{ name: "deprecated", number: 33, type: 8, label: 1, defaultValue: "false" }, { name: "idempotency_level", number: 34, type: 14, label: 1, typeName: ".google.protobuf.MethodOptions.IdempotencyLevel", defaultValue: "IDEMPOTENCY_UNKNOWN" }, { name: "features", number: 35, type: 11, label: 1, typeName: ".google.protobuf.FeatureSet" }, { name: "uninterpreted_option", number: 999, type: 11, label: 3, typeName: ".google.protobuf.UninterpretedOption" }], enumType: [{ name: "IdempotencyLevel", value: [{ name: "IDEMPOTENCY_UNKNOWN", number: 0 }, { name: "NO_SIDE_EFFECTS", number: 1 }, { name: "IDEMPOTENT", number: 2 }] }], extensionRange: [{ start: 990, end: 999 }, { start: 1e3, end: 536870912 }] }, { name: "UninterpretedOption", field: [{ name: "name", number: 2, type: 11, label: 3, typeName: ".google.protobuf.UninterpretedOption.NamePart" }, { name: "identifier_value", number: 3, type: 9, label: 1 }, { name: "positive_int_value", number: 4, type: 4, label: 1 }, { name: "negative_int_value", number: 5, type: 3, label: 1 }, { name: "double_value", number: 6, type: 1, label: 1 }, { name: "string_value", number: 7, type: 12, label: 1 }, { name: "aggregate_value", number: 8, type: 9, label: 1 }], nestedType: [{ name: "NamePart", field: [{ name: "name_part", number: 1, type: 9, label: 2 }, { name: "is_extension", number: 2, type: 8, label: 2 }] }] }, { name: "FeatureSet", field: [{ name: "field_presence", number: 1, type: 14, label: 1, typeName: ".google.protobuf.FeatureSet.FieldPresence", options: { retention: 1, targets: [4, 1], editionDefaults: [{ value: "EXPLICIT", edition: 900 }, { value: "IMPLICIT", edition: 999 }, { value: "EXPLICIT", edition: 1e3 }] } }, { name: "enum_type", number: 2, type: 14, label: 1, typeName: ".google.protobuf.FeatureSet.EnumType", options: { retention: 1, targets: [6, 1], editionDefaults: [{ value: "CLOSED", edition: 900 }, { value: "OPEN", edition: 999 }] } }, { name: "repeated_field_encoding", number: 3, type: 14, label: 1, typeName: ".google.protobuf.FeatureSet.RepeatedFieldEncoding", options: { retention: 1, targets: [4, 1], editionDefaults: [{ value: "EXPANDED", edition: 900 }, { value: "PACKED", edition: 999 }] } }, { name: "utf8_validation", number: 4, type: 14, label: 1, typeName: ".google.protobuf.FeatureSet.Utf8Validation", options: { retention: 1, targets: [4, 1], editionDefaults: [{ value: "NONE", edition: 900 }, { value: "VERIFY", edition: 999 }] } }, { name: "message_encoding", number: 5, type: 14, label: 1, typeName: ".google.protobuf.FeatureSet.MessageEncoding", options: { retention: 1, targets: [4, 1], editionDefaults: [{ value: "LENGTH_PREFIXED", edition: 900 }] } }, { name: "json_format", number: 6, type: 14, label: 1, typeName: ".google.protobuf.FeatureSet.JsonFormat", options: { retention: 1, targets: [3, 6, 1], editionDefaults: [{ value: "LEGACY_BEST_EFFORT", edition: 900 }, { value: "ALLOW", edition: 999 }] } }, { name: "enforce_naming_style", number: 7, type: 14, label: 1, typeName: ".google.protobuf.FeatureSet.EnforceNamingStyle", options: { retention: 2, targets: [1, 2, 3, 4, 5, 6, 7, 8, 9], editionDefaults: [{ value: "STYLE_LEGACY", edition: 900 }, { value: "STYLE2024", edition: 1001 }, { value: "STYLE2026", edition: 1002 }] } }, { name: "default_symbol_visibility", number: 8, type: 14, label: 1, typeName: ".google.protobuf.FeatureSet.VisibilityFeature.DefaultSymbolVisibility", options: { retention: 2, targets: [1], editionDefaults: [{ value: "EXPORT_ALL", edition: 900 }, { value: "EXPORT_TOP_LEVEL", edition: 1001 }, { value: "STRICT", edition: 1002 }] } }, { name: "enforce_proto_limits", number: 9, type: 14, label: 1, typeName: ".google.protobuf.FeatureSet.ProtoLimitsFeature.EnforceProtoLimits", options: { retention: 2, targets: [6, 3, 4, 5], editionDefaults: [{ value: "LEGACY_NO_EXPLICIT_LIMITS", edition: 900 }, { value: "PROTO_LIMITS2026", edition: 1002 }] } }], nestedType: [{ name: "VisibilityFeature", enumType: [{ name: "DefaultSymbolVisibility", value: [{ name: "DEFAULT_SYMBOL_VISIBILITY_UNKNOWN", number: 0 }, { name: "EXPORT_ALL", number: 1 }, { name: "EXPORT_TOP_LEVEL", number: 2 }, { name: "LOCAL_ALL", number: 3 }, { name: "STRICT", number: 4 }] }] }, { name: "ProtoLimitsFeature", enumType: [{ name: "EnforceProtoLimits", value: [{ name: "PROTO_LIMITS_UNKNOWN", number: 0 }, { name: "LEGACY_NO_EXPLICIT_LIMITS", number: 1 }, { name: "PROTO_LIMITS2026", number: 2 }] }] }], enumType: [{ name: "FieldPresence", value: [{ name: "FIELD_PRESENCE_UNKNOWN", number: 0 }, { name: "EXPLICIT", number: 1 }, { name: "IMPLICIT", number: 2 }, { name: "LEGACY_REQUIRED", number: 3 }] }, { name: "EnumType", value: [{ name: "ENUM_TYPE_UNKNOWN", number: 0 }, { name: "OPEN", number: 1 }, { name: "CLOSED", number: 2 }] }, { name: "RepeatedFieldEncoding", value: [{ name: "REPEATED_FIELD_ENCODING_UNKNOWN", number: 0 }, { name: "PACKED", number: 1 }, { name: "EXPANDED", number: 2 }] }, { name: "Utf8Validation", value: [{ name: "UTF8_VALIDATION_UNKNOWN", number: 0 }, { name: "VERIFY", number: 2 }, { name: "NONE", number: 3 }] }, { name: "MessageEncoding", value: [{ name: "MESSAGE_ENCODING_UNKNOWN", number: 0 }, { name: "LENGTH_PREFIXED", number: 1 }, { name: "DELIMITED", number: 2 }] }, { name: "JsonFormat", value: [{ name: "JSON_FORMAT_UNKNOWN", number: 0 }, { name: "ALLOW", number: 1 }, { name: "LEGACY_BEST_EFFORT", number: 2 }] }, { name: "EnforceNamingStyle", value: [{ name: "ENFORCE_NAMING_STYLE_UNKNOWN", number: 0 }, { name: "STYLE2024", number: 1 }, { name: "STYLE_LEGACY", number: 2 }, { name: "STYLE2026", number: 3 }] }], extensionRange: [{ start: 1e3, end: 9995 }, { start: 9995, end: 1e4 }, { start: 1e4, end: 10001 }] }, { name: "FeatureSetDefaults", field: [{ name: "defaults", number: 1, type: 11, label: 3, typeName: ".google.protobuf.FeatureSetDefaults.FeatureSetEditionDefault" }, { name: "minimum_edition", number: 4, type: 14, label: 1, typeName: ".google.protobuf.Edition" }, { name: "maximum_edition", number: 5, type: 14, label: 1, typeName: ".google.protobuf.Edition" }], nestedType: [{ name: "FeatureSetEditionDefault", field: [{ name: "edition", number: 3, type: 14, label: 1, typeName: ".google.protobuf.Edition" }, { name: "overridable_features", number: 4, type: 11, label: 1, typeName: ".google.protobuf.FeatureSet" }, { name: "fixed_features", number: 5, type: 11, label: 1, typeName: ".google.protobuf.FeatureSet" }] }] }, { name: "SourceCodeInfo", field: [{ name: "location", number: 1, type: 11, label: 3, typeName: ".google.protobuf.SourceCodeInfo.Location" }], nestedType: [{ name: "Location", field: [{ name: "path", number: 1, type: 5, label: 3, options: { packed: !0 } }, { name: "span", number: 2, type: 5, label: 3, options: { packed: !0 } }, { name: "leading_comments", number: 3, type: 9, label: 1 }, { name: "trailing_comments", number: 4, type: 9, label: 1 }, { name: "leading_detached_comments", number: 6, type: 9, label: 3 }] }], extensionRange: [{ start: 536e6, end: 536000001 }] }, { name: "GeneratedCodeInfo", field: [{ name: "annotation", number: 1, type: 11, label: 3, typeName: ".google.protobuf.GeneratedCodeInfo.Annotation" }], nestedType: [{ name: "Annotation", field: [{ name: "path", number: 1, type: 5, label: 3, options: { packed: !0 } }, { name: "source_file", number: 2, type: 9, label: 1 }, { name: "begin", number: 3, type: 5, label: 1 }, { name: "end", number: 4, type: 5, label: 1 }, { name: "semantic", number: 5, type: 14, label: 1, typeName: ".google.protobuf.GeneratedCodeInfo.Annotation.Semantic" }], enumType: [{ name: "Semantic", value: [{ name: "NONE", number: 0 }, { name: "SET", number: 1 }, { name: "ALIAS", number: 2 }] }] }] }], enumType: [{ name: "Edition", value: [{ name: "EDITION_UNKNOWN", number: 0 }, { name: "EDITION_LEGACY", number: 900 }, { name: "EDITION_PROTO2", number: 998 }, { name: "EDITION_PROTO3", number: 999 }, { name: "EDITION_2023", number: 1e3 }, { name: "EDITION_2024", number: 1001 }, { name: "EDITION_2026", number: 1002 }, { name: "EDITION_UNSTABLE", number: 9999 }, { name: "EDITION_1_TEST_ONLY", number: 1 }, { name: "EDITION_2_TEST_ONLY", number: 2 }, { name: "EDITION_99997_TEST_ONLY", number: 99997 }, { name: "EDITION_99998_TEST_ONLY", number: 99998 }, { name: "EDITION_99999_TEST_ONLY", number: 99999 }, { name: "EDITION_MAX", number: 2147483647 }] }, { name: "SymbolVisibility", value: [{ name: "VISIBILITY_UNSET", number: 0 }, { name: "VISIBILITY_LOCAL", number: 1 }, { name: "VISIBILITY_EXPORT", number: 2 }] }] });
var FileDescriptorProtoSchema = /* @__PURE__ */ messageDesc(file_google_protobuf_descriptor, 1);
var ExtensionRangeOptions_VerificationState;
(function(ExtensionRangeOptions_VerificationState2) {
  ExtensionRangeOptions_VerificationState2[ExtensionRangeOptions_VerificationState2.DECLARATION = 0] = "DECLARATION", ExtensionRangeOptions_VerificationState2[ExtensionRangeOptions_VerificationState2.UNVERIFIED = 1] = "UNVERIFIED";
})(ExtensionRangeOptions_VerificationState || (ExtensionRangeOptions_VerificationState = {}));
var FieldDescriptorProto_Type;
(function(FieldDescriptorProto_Type2) {
  FieldDescriptorProto_Type2[FieldDescriptorProto_Type2.DOUBLE = 1] = "DOUBLE", FieldDescriptorProto_Type2[FieldDescriptorProto_Type2.FLOAT = 2] = "FLOAT", FieldDescriptorProto_Type2[FieldDescriptorProto_Type2.INT64 = 3] = "INT64", FieldDescriptorProto_Type2[FieldDescriptorProto_Type2.UINT64 = 4] = "UINT64", FieldDescriptorProto_Type2[FieldDescriptorProto_Type2.INT32 = 5] = "INT32", FieldDescriptorProto_Type2[FieldDescriptorProto_Type2.FIXED64 = 6] = "FIXED64", FieldDescriptorProto_Type2[FieldDescriptorProto_Type2.FIXED32 = 7] = "FIXED32", FieldDescriptorProto_Type2[FieldDescriptorProto_Type2.BOOL = 8] = "BOOL", FieldDescriptorProto_Type2[FieldDescriptorProto_Type2.STRING = 9] = "STRING", FieldDescriptorProto_Type2[FieldDescriptorProto_Type2.GROUP = 10] = "GROUP", FieldDescriptorProto_Type2[FieldDescriptorProto_Type2.MESSAGE = 11] = "MESSAGE", FieldDescriptorProto_Type2[FieldDescriptorProto_Type2.BYTES = 12] = "BYTES", FieldDescriptorProto_Type2[FieldDescriptorProto_Type2.UINT32 = 13] = "UINT32", FieldDescriptorProto_Type2[FieldDescriptorProto_Type2.ENUM = 14] = "ENUM", FieldDescriptorProto_Type2[FieldDescriptorProto_Type2.SFIXED32 = 15] = "SFIXED32", FieldDescriptorProto_Type2[FieldDescriptorProto_Type2.SFIXED64 = 16] = "SFIXED64", FieldDescriptorProto_Type2[FieldDescriptorProto_Type2.SINT32 = 17] = "SINT32", FieldDescriptorProto_Type2[FieldDescriptorProto_Type2.SINT64 = 18] = "SINT64";
})(FieldDescriptorProto_Type || (FieldDescriptorProto_Type = {}));
var FieldDescriptorProto_Label;
(function(FieldDescriptorProto_Label2) {
  FieldDescriptorProto_Label2[FieldDescriptorProto_Label2.OPTIONAL = 1] = "OPTIONAL", FieldDescriptorProto_Label2[FieldDescriptorProto_Label2.REPEATED = 3] = "REPEATED", FieldDescriptorProto_Label2[FieldDescriptorProto_Label2.REQUIRED = 2] = "REQUIRED";
})(FieldDescriptorProto_Label || (FieldDescriptorProto_Label = {}));
var FileOptions_OptimizeMode;
(function(FileOptions_OptimizeMode2) {
  FileOptions_OptimizeMode2[FileOptions_OptimizeMode2.SPEED = 1] = "SPEED", FileOptions_OptimizeMode2[FileOptions_OptimizeMode2.CODE_SIZE = 2] = "CODE_SIZE", FileOptions_OptimizeMode2[FileOptions_OptimizeMode2.LITE_RUNTIME = 3] = "LITE_RUNTIME";
})(FileOptions_OptimizeMode || (FileOptions_OptimizeMode = {}));
var FieldOptions_CType;
(function(FieldOptions_CType2) {
  FieldOptions_CType2[FieldOptions_CType2.STRING = 0] = "STRING", FieldOptions_CType2[FieldOptions_CType2.CORD = 1] = "CORD", FieldOptions_CType2[FieldOptions_CType2.STRING_PIECE = 2] = "STRING_PIECE";
})(FieldOptions_CType || (FieldOptions_CType = {}));
var FieldOptions_JSType;
(function(FieldOptions_JSType2) {
  FieldOptions_JSType2[FieldOptions_JSType2.JS_NORMAL = 0] = "JS_NORMAL", FieldOptions_JSType2[FieldOptions_JSType2.JS_STRING = 1] = "JS_STRING", FieldOptions_JSType2[FieldOptions_JSType2.JS_NUMBER = 2] = "JS_NUMBER";
})(FieldOptions_JSType || (FieldOptions_JSType = {}));
var FieldOptions_OptionRetention;
(function(FieldOptions_OptionRetention2) {
  FieldOptions_OptionRetention2[FieldOptions_OptionRetention2.RETENTION_UNKNOWN = 0] = "RETENTION_UNKNOWN", FieldOptions_OptionRetention2[FieldOptions_OptionRetention2.RETENTION_RUNTIME = 1] = "RETENTION_RUNTIME", FieldOptions_OptionRetention2[FieldOptions_OptionRetention2.RETENTION_SOURCE = 2] = "RETENTION_SOURCE";
})(FieldOptions_OptionRetention || (FieldOptions_OptionRetention = {}));
var FieldOptions_OptionTargetType;
(function(FieldOptions_OptionTargetType2) {
  FieldOptions_OptionTargetType2[FieldOptions_OptionTargetType2.TARGET_TYPE_UNKNOWN = 0] = "TARGET_TYPE_UNKNOWN", FieldOptions_OptionTargetType2[FieldOptions_OptionTargetType2.TARGET_TYPE_FILE = 1] = "TARGET_TYPE_FILE", FieldOptions_OptionTargetType2[FieldOptions_OptionTargetType2.TARGET_TYPE_EXTENSION_RANGE = 2] = "TARGET_TYPE_EXTENSION_RANGE", FieldOptions_OptionTargetType2[FieldOptions_OptionTargetType2.TARGET_TYPE_MESSAGE = 3] = "TARGET_TYPE_MESSAGE", FieldOptions_OptionTargetType2[FieldOptions_OptionTargetType2.TARGET_TYPE_FIELD = 4] = "TARGET_TYPE_FIELD", FieldOptions_OptionTargetType2[FieldOptions_OptionTargetType2.TARGET_TYPE_ONEOF = 5] = "TARGET_TYPE_ONEOF", FieldOptions_OptionTargetType2[FieldOptions_OptionTargetType2.TARGET_TYPE_ENUM = 6] = "TARGET_TYPE_ENUM", FieldOptions_OptionTargetType2[FieldOptions_OptionTargetType2.TARGET_TYPE_ENUM_ENTRY = 7] = "TARGET_TYPE_ENUM_ENTRY", FieldOptions_OptionTargetType2[FieldOptions_OptionTargetType2.TARGET_TYPE_SERVICE = 8] = "TARGET_TYPE_SERVICE", FieldOptions_OptionTargetType2[FieldOptions_OptionTargetType2.TARGET_TYPE_METHOD = 9] = "TARGET_TYPE_METHOD";
})(FieldOptions_OptionTargetType || (FieldOptions_OptionTargetType = {}));
var MethodOptions_IdempotencyLevel;
(function(MethodOptions_IdempotencyLevel2) {
  MethodOptions_IdempotencyLevel2[MethodOptions_IdempotencyLevel2.IDEMPOTENCY_UNKNOWN = 0] = "IDEMPOTENCY_UNKNOWN", MethodOptions_IdempotencyLevel2[MethodOptions_IdempotencyLevel2.NO_SIDE_EFFECTS = 1] = "NO_SIDE_EFFECTS", MethodOptions_IdempotencyLevel2[MethodOptions_IdempotencyLevel2.IDEMPOTENT = 2] = "IDEMPOTENT";
})(MethodOptions_IdempotencyLevel || (MethodOptions_IdempotencyLevel = {}));
var FeatureSet_VisibilityFeature_DefaultSymbolVisibility;
(function(FeatureSet_VisibilityFeature_DefaultSymbolVisibility2) {
  FeatureSet_VisibilityFeature_DefaultSymbolVisibility2[FeatureSet_VisibilityFeature_DefaultSymbolVisibility2.DEFAULT_SYMBOL_VISIBILITY_UNKNOWN = 0] = "DEFAULT_SYMBOL_VISIBILITY_UNKNOWN", FeatureSet_VisibilityFeature_DefaultSymbolVisibility2[FeatureSet_VisibilityFeature_DefaultSymbolVisibility2.EXPORT_ALL = 1] = "EXPORT_ALL", FeatureSet_VisibilityFeature_DefaultSymbolVisibility2[FeatureSet_VisibilityFeature_DefaultSymbolVisibility2.EXPORT_TOP_LEVEL = 2] = "EXPORT_TOP_LEVEL", FeatureSet_VisibilityFeature_DefaultSymbolVisibility2[FeatureSet_VisibilityFeature_DefaultSymbolVisibility2.LOCAL_ALL = 3] = "LOCAL_ALL", FeatureSet_VisibilityFeature_DefaultSymbolVisibility2[FeatureSet_VisibilityFeature_DefaultSymbolVisibility2.STRICT = 4] = "STRICT";
})(FeatureSet_VisibilityFeature_DefaultSymbolVisibility || (FeatureSet_VisibilityFeature_DefaultSymbolVisibility = {}));
var FeatureSet_ProtoLimitsFeature_EnforceProtoLimits;
(function(FeatureSet_ProtoLimitsFeature_EnforceProtoLimits2) {
  FeatureSet_ProtoLimitsFeature_EnforceProtoLimits2[FeatureSet_ProtoLimitsFeature_EnforceProtoLimits2.PROTO_LIMITS_UNKNOWN = 0] = "PROTO_LIMITS_UNKNOWN", FeatureSet_ProtoLimitsFeature_EnforceProtoLimits2[FeatureSet_ProtoLimitsFeature_EnforceProtoLimits2.LEGACY_NO_EXPLICIT_LIMITS = 1] = "LEGACY_NO_EXPLICIT_LIMITS", FeatureSet_ProtoLimitsFeature_EnforceProtoLimits2[FeatureSet_ProtoLimitsFeature_EnforceProtoLimits2.PROTO_LIMITS2026 = 2] = "PROTO_LIMITS2026";
})(FeatureSet_ProtoLimitsFeature_EnforceProtoLimits || (FeatureSet_ProtoLimitsFeature_EnforceProtoLimits = {}));
var FeatureSet_FieldPresence;
(function(FeatureSet_FieldPresence2) {
  FeatureSet_FieldPresence2[FeatureSet_FieldPresence2.FIELD_PRESENCE_UNKNOWN = 0] = "FIELD_PRESENCE_UNKNOWN", FeatureSet_FieldPresence2[FeatureSet_FieldPresence2.EXPLICIT = 1] = "EXPLICIT", FeatureSet_FieldPresence2[FeatureSet_FieldPresence2.IMPLICIT = 2] = "IMPLICIT", FeatureSet_FieldPresence2[FeatureSet_FieldPresence2.LEGACY_REQUIRED = 3] = "LEGACY_REQUIRED";
})(FeatureSet_FieldPresence || (FeatureSet_FieldPresence = {}));
var FeatureSet_EnumType;
(function(FeatureSet_EnumType2) {
  FeatureSet_EnumType2[FeatureSet_EnumType2.ENUM_TYPE_UNKNOWN = 0] = "ENUM_TYPE_UNKNOWN", FeatureSet_EnumType2[FeatureSet_EnumType2.OPEN = 1] = "OPEN", FeatureSet_EnumType2[FeatureSet_EnumType2.CLOSED = 2] = "CLOSED";
})(FeatureSet_EnumType || (FeatureSet_EnumType = {}));
var FeatureSet_RepeatedFieldEncoding;
(function(FeatureSet_RepeatedFieldEncoding2) {
  FeatureSet_RepeatedFieldEncoding2[FeatureSet_RepeatedFieldEncoding2.REPEATED_FIELD_ENCODING_UNKNOWN = 0] = "REPEATED_FIELD_ENCODING_UNKNOWN", FeatureSet_RepeatedFieldEncoding2[FeatureSet_RepeatedFieldEncoding2.PACKED = 1] = "PACKED", FeatureSet_RepeatedFieldEncoding2[FeatureSet_RepeatedFieldEncoding2.EXPANDED = 2] = "EXPANDED";
})(FeatureSet_RepeatedFieldEncoding || (FeatureSet_RepeatedFieldEncoding = {}));
var FeatureSet_Utf8Validation;
(function(FeatureSet_Utf8Validation2) {
  FeatureSet_Utf8Validation2[FeatureSet_Utf8Validation2.UTF8_VALIDATION_UNKNOWN = 0] = "UTF8_VALIDATION_UNKNOWN", FeatureSet_Utf8Validation2[FeatureSet_Utf8Validation2.VERIFY = 2] = "VERIFY", FeatureSet_Utf8Validation2[FeatureSet_Utf8Validation2.NONE = 3] = "NONE";
})(FeatureSet_Utf8Validation || (FeatureSet_Utf8Validation = {}));
var FeatureSet_MessageEncoding;
(function(FeatureSet_MessageEncoding2) {
  FeatureSet_MessageEncoding2[FeatureSet_MessageEncoding2.MESSAGE_ENCODING_UNKNOWN = 0] = "MESSAGE_ENCODING_UNKNOWN", FeatureSet_MessageEncoding2[FeatureSet_MessageEncoding2.LENGTH_PREFIXED = 1] = "LENGTH_PREFIXED", FeatureSet_MessageEncoding2[FeatureSet_MessageEncoding2.DELIMITED = 2] = "DELIMITED";
})(FeatureSet_MessageEncoding || (FeatureSet_MessageEncoding = {}));
var FeatureSet_JsonFormat;
(function(FeatureSet_JsonFormat2) {
  FeatureSet_JsonFormat2[FeatureSet_JsonFormat2.JSON_FORMAT_UNKNOWN = 0] = "JSON_FORMAT_UNKNOWN", FeatureSet_JsonFormat2[FeatureSet_JsonFormat2.ALLOW = 1] = "ALLOW", FeatureSet_JsonFormat2[FeatureSet_JsonFormat2.LEGACY_BEST_EFFORT = 2] = "LEGACY_BEST_EFFORT";
})(FeatureSet_JsonFormat || (FeatureSet_JsonFormat = {}));
var FeatureSet_EnforceNamingStyle;
(function(FeatureSet_EnforceNamingStyle2) {
  FeatureSet_EnforceNamingStyle2[FeatureSet_EnforceNamingStyle2.ENFORCE_NAMING_STYLE_UNKNOWN = 0] = "ENFORCE_NAMING_STYLE_UNKNOWN", FeatureSet_EnforceNamingStyle2[FeatureSet_EnforceNamingStyle2.STYLE2024 = 1] = "STYLE2024", FeatureSet_EnforceNamingStyle2[FeatureSet_EnforceNamingStyle2.STYLE_LEGACY = 2] = "STYLE_LEGACY", FeatureSet_EnforceNamingStyle2[FeatureSet_EnforceNamingStyle2.STYLE2026 = 3] = "STYLE2026";
})(FeatureSet_EnforceNamingStyle || (FeatureSet_EnforceNamingStyle = {}));
var GeneratedCodeInfo_Annotation_Semantic;
(function(GeneratedCodeInfo_Annotation_Semantic2) {
  GeneratedCodeInfo_Annotation_Semantic2[GeneratedCodeInfo_Annotation_Semantic2.NONE = 0] = "NONE", GeneratedCodeInfo_Annotation_Semantic2[GeneratedCodeInfo_Annotation_Semantic2.SET = 1] = "SET", GeneratedCodeInfo_Annotation_Semantic2[GeneratedCodeInfo_Annotation_Semantic2.ALIAS = 2] = "ALIAS";
})(GeneratedCodeInfo_Annotation_Semantic || (GeneratedCodeInfo_Annotation_Semantic = {}));
var Edition;
(function(Edition2) {
  Edition2[Edition2.EDITION_UNKNOWN = 0] = "EDITION_UNKNOWN", Edition2[Edition2.EDITION_LEGACY = 900] = "EDITION_LEGACY", Edition2[Edition2.EDITION_PROTO2 = 998] = "EDITION_PROTO2", Edition2[Edition2.EDITION_PROTO3 = 999] = "EDITION_PROTO3", Edition2[Edition2.EDITION_2023 = 1e3] = "EDITION_2023", Edition2[Edition2.EDITION_2024 = 1001] = "EDITION_2024", Edition2[Edition2.EDITION_2026 = 1002] = "EDITION_2026", Edition2[Edition2.EDITION_UNSTABLE = 9999] = "EDITION_UNSTABLE", Edition2[Edition2.EDITION_1_TEST_ONLY = 1] = "EDITION_1_TEST_ONLY", Edition2[Edition2.EDITION_2_TEST_ONLY = 2] = "EDITION_2_TEST_ONLY", Edition2[Edition2.EDITION_99997_TEST_ONLY = 99997] = "EDITION_99997_TEST_ONLY", Edition2[Edition2.EDITION_99998_TEST_ONLY = 99998] = "EDITION_99998_TEST_ONLY", Edition2[Edition2.EDITION_99999_TEST_ONLY = 99999] = "EDITION_99999_TEST_ONLY", Edition2[Edition2.EDITION_MAX = 2147483647] = "EDITION_MAX";
})(Edition || (Edition = {}));
var SymbolVisibility;
(function(SymbolVisibility2) {
  SymbolVisibility2[SymbolVisibility2.VISIBILITY_UNSET = 0] = "VISIBILITY_UNSET", SymbolVisibility2[SymbolVisibility2.VISIBILITY_LOCAL = 1] = "VISIBILITY_LOCAL", SymbolVisibility2[SymbolVisibility2.VISIBILITY_EXPORT = 2] = "VISIBILITY_EXPORT";
})(SymbolVisibility || (SymbolVisibility = {}));

// node_modules/@bufbuild/protobuf/dist/esm/from-binary.js
function makeReadContext(options) {
  return Object.assign(Object.assign({ readUnknownFields: !0, recursionLimit: 100 }, options), { depth: 0 });
}
function fromBinary(schema, bytes, options) {
  let message = create(schema);
  return compiledReader(schema).read(message, new BinaryReader(bytes), makeReadContext(options), bytes.byteLength), message;
}
var compiledReaders = /* @__PURE__ */ new WeakMap();
function compiledReader(desc) {
  let compiled = compiledReaders.get(desc);
  return compiled === void 0 && (compiled = compileMessage(desc)), compiled;
}
function compileMessage(desc) {
  let descString = String(desc), fieldReaders = /* @__PURE__ */ new Map(), compiled = {
    read: compileMessageReader(descString, fieldReaders),
    readGroup: compileGroupReader(descString, fieldReaders)
  };
  compiledReaders.set(desc, compiled);
  for (let field of desc.fields)
    fieldReaders.set(field.number, compileFieldReader(field));
  return compiled;
}
function compileMessageReader(descString, fieldReaders) {
  return (message, reader, ctx, length) => {
    var _a;
    if (++ctx.depth > ctx.recursionLimit)
      throw new Error(`cannot decode ${descString} from binary: maximum recursion depth of ${ctx.recursionLimit} reached`);
    let end = reader.pos + length, unknownFields = (_a = message.$unknown) !== null && _a !== void 0 ? _a : [];
    for (; reader.pos < end; ) {
      let [fieldNo, wireType] = reader.tag(), fieldReader = fieldReaders.get(fieldNo);
      if (fieldReader === void 0) {
        let data = reader.skip(wireType, fieldNo, ctx.recursionLimit - ctx.depth);
        ctx.readUnknownFields && unknownFields.push({ no: fieldNo, wireType, data });
        continue;
      }
      fieldReader(message, reader, ctx, wireType);
    }
    unknownFields.length > 0 && (message.$unknown = unknownFields), ctx.depth--;
  };
}
function compileGroupReader(descString, fieldReaders) {
  return (message, reader, ctx, fieldNo) => {
    var _a;
    if (++ctx.depth > ctx.recursionLimit)
      throw new Error(`cannot decode ${descString} from binary: maximum recursion depth of ${ctx.recursionLimit} reached`);
    let recordFieldNo, wireType, unknownFields = (_a = message.$unknown) !== null && _a !== void 0 ? _a : [];
    for (; reader.pos < reader.len && ([recordFieldNo, wireType] = reader.tag(), wireType != WireType.EndGroup); ) {
      let fieldReader = fieldReaders.get(recordFieldNo);
      if (fieldReader === void 0) {
        let data = reader.skip(wireType, recordFieldNo, ctx.recursionLimit - ctx.depth);
        ctx.readUnknownFields && unknownFields.push({ no: recordFieldNo, wireType, data });
        continue;
      }
      fieldReader(message, reader, ctx, wireType);
    }
    if (wireType != WireType.EndGroup || recordFieldNo !== fieldNo)
      throw new Error("invalid end group tag");
    unknownFields.length > 0 && (message.$unknown = unknownFields), ctx.depth--;
  };
}
function compileFieldReader(field) {
  switch (field.fieldKind) {
    case "scalar":
      return compileScalarFieldReader(field);
    case "enum":
      return compileEnumFieldReader(field);
    case "message":
      return compileMessageFieldReader(field);
    case "list":
      return compileListFieldReader(field);
    case "map":
      return compileMapFieldReader(field);
  }
}
function compileScalarFieldReader(field) {
  let readScalar = compileScalarReader(field.scalar, field.utf8Validation, field.longAsString), localName = field.localName;
  if (field.oneof) {
    let oneofLocalName = field.oneof.localName;
    return (message, reader) => {
      message[oneofLocalName] = {
        case: localName,
        value: readScalar(reader)
      };
    };
  }
  return (message, reader) => {
    message[localName] = readScalar(reader);
  };
}
function compileEnumFieldReader(field) {
  var _a;
  let localName = field.localName, oneofLocalName = (_a = field.oneof) === null || _a === void 0 ? void 0 : _a.localName;
  if (field.enum.open)
    return oneofLocalName !== void 0 ? (message, reader) => {
      message[oneofLocalName] = { case: localName, value: reader.int32() };
    } : (message, reader) => {
      message[localName] = reader.int32();
    };
  let values = field.enum.values, fieldNo = field.number;
  return (message, reader, ctx, wireType) => {
    var _a2;
    let val = reader.int32();
    if (values.some((v) => v.number === val))
      oneofLocalName !== void 0 ? message[oneofLocalName] = { case: localName, value: val } : message[localName] = val;
    else if (ctx.readUnknownFields) {
      let bytes = [];
      varint32write(val, bytes);
      let unknownFields = (_a2 = message.$unknown) !== null && _a2 !== void 0 ? _a2 : [];
      unknownFields.push({
        no: fieldNo,
        wireType,
        data: new Uint8Array(bytes)
      }), message.$unknown = unknownFields;
    }
  };
}
function compileMessageFieldReader(field) {
  let localName = field.localName, { toMessage, toLocal } = localMessageMapper(field), readChild = compileChildReader(field);
  if (field.oneof) {
    let oneofLocalName = field.oneof.localName;
    return (message, reader, ctx) => {
      let oneof = message[oneofLocalName], child = toMessage(oneof.case === localName ? oneof.value : void 0);
      readChild(child, reader, ctx), message[oneofLocalName] = { case: localName, value: toLocal(child) };
    };
  }
  return (message, reader, ctx) => {
    let child = toMessage(message[localName]);
    readChild(child, reader, ctx), message[localName] = toLocal(child);
  };
}
function compileChildReader(field) {
  let compiledChild = compiledReader(field.message);
  if (field.delimitedEncoding) {
    let fieldNo = field.number;
    return (child, reader, ctx) => compiledChild.readGroup(child, reader, ctx, fieldNo);
  }
  return (child, reader, ctx) => compiledChild.read(child, reader, ctx, reader.uint32());
}
function compileListFieldReader(field) {
  let localName = field.localName;
  if (field.listKind == "message") {
    let { toMessage, toLocal } = localMessageMapper(field), readChild = compileChildReader(field);
    return (message, reader, ctx) => {
      let child = toMessage(void 0);
      readChild(child, reader, ctx), message[localName].push(toLocal(child));
    };
  }
  let scalarType = field.listKind == "enum" ? ScalarType.INT32 : field.scalar, longAsString = field.listKind == "scalar" ? field.longAsString : !1, readScalar = compileScalarReader(scalarType, field.utf8Validation, longAsString), packedPossible = scalarType != ScalarType.STRING && scalarType != ScalarType.BYTES;
  return (message, reader, ctx, wireType) => {
    let items = message[localName];
    if (wireType == WireType.LengthDelimited && packedPossible) {
      let end = reader.uint32() + reader.pos;
      for (; reader.pos < end; )
        items.push(readScalar(reader));
    } else
      items.push(readScalar(reader));
  };
}
function compileMapFieldReader(field) {
  let localName = field.localName, readKey = compileScalarReader(field.mapKey, field.utf8Validation, !1), keyZero = scalarZeroValue(field.mapKey, !1), readValue, valueDefault;
  switch (field.mapKind) {
    case "scalar": {
      let scalar = field.scalar, readScalar = compileScalarReader(scalar, field.utf8Validation, !1);
      if (readValue = (reader) => readScalar(reader), scalar == ScalarType.BYTES)
        valueDefault = () => new Uint8Array(0);
      else {
        let zero = scalarZeroValue(scalar, !1);
        valueDefault = () => zero;
      }
      break;
    }
    case "enum": {
      let zero = field.enum.values[0].number;
      readValue = (reader) => reader.int32(), valueDefault = () => zero;
      break;
    }
    case "message": {
      let { toMessage, toLocal } = localMessageMapper(field), readChild = compiledReader(field.message).read;
      readValue = (reader, ctx, existing) => {
        let child = toMessage(existing);
        return readChild(child, reader, ctx, reader.uint32()), toLocal(child);
      }, valueDefault = () => toLocal(toMessage(void 0));
      break;
    }
  }
  return (message, reader, ctx) => {
    let record = message[localName], key2, val, len = reader.uint32(), end = reader.pos + len;
    for (; reader.pos < end; ) {
      let [fieldNo, wireType] = reader.tag();
      switch (fieldNo) {
        case 1:
          key2 = readKey(reader);
          break;
        case 2:
          val = readValue(reader, ctx, val);
          break;
        default:
          reader.skip(wireType, fieldNo, ctx.recursionLimit - ctx.depth);
      }
    }
    key2 === void 0 && (key2 = keyZero), val === void 0 && (val = valueDefault()), setOwn(record, key2, val);
  };
}
function compileScalarReader(type, utf8Validation, longAsString) {
  switch (type) {
    case ScalarType.STRING:
      return (reader) => reader.string(utf8Validation);
    case ScalarType.BOOL:
      return (reader) => reader.bool();
    case ScalarType.DOUBLE:
      return (reader) => reader.double();
    case ScalarType.FLOAT:
      return (reader) => reader.float();
    case ScalarType.INT32:
      return (reader) => reader.int32();
    case ScalarType.INT64:
      return longAsString ? (reader) => String(reader.int64()) : (reader) => reader.int64();
    case ScalarType.UINT64:
      return longAsString ? (reader) => String(reader.uint64()) : (reader) => reader.uint64();
    case ScalarType.FIXED64:
      return longAsString ? (reader) => String(reader.fixed64()) : (reader) => reader.fixed64();
    case ScalarType.BYTES:
      return (reader) => reader.bytes();
    case ScalarType.FIXED32:
      return (reader) => reader.fixed32();
    case ScalarType.SFIXED32:
      return (reader) => reader.sfixed32();
    case ScalarType.SFIXED64:
      return longAsString ? (reader) => String(reader.sfixed64()) : (reader) => reader.sfixed64();
    case ScalarType.SINT64:
      return longAsString ? (reader) => String(reader.sint64()) : (reader) => reader.sint64();
    case ScalarType.UINT32:
      return (reader) => reader.uint32();
    case ScalarType.SINT32:
      return (reader) => reader.sint32();
  }
}

// node_modules/@bufbuild/protobuf/dist/esm/codegenv2/file.js
function fileDesc(b64, imports) {
  var _a;
  let root = fromBinary(FileDescriptorProtoSchema, base64Decode(b64));
  return root.messageType.forEach(restoreJsonNames), root.dependency = (_a = imports?.map((f) => f.proto.name)) !== null && _a !== void 0 ? _a : [], createEmbeddedFileRegistry(root, (protoFileName) => imports?.find((f) => f.proto.name === protoFileName)).getFile(root.name);
}

// node_modules/@bufbuild/protobuf/dist/esm/to-binary.js
var IMPLICIT3 = 2, LEGACY_REQUIRED2 = 3, writeDefaults = {
  writeUnknownFields: !0
};
function makeWriteOptions(options) {
  return options ? Object.assign(Object.assign({}, writeDefaults), options) : writeDefaults;
}
function toBinary(schema, message, options) {
  let writer = new BinaryWriter();
  return compiledWriter(schema)(writer, makeWriteOptions(options), message), writer.finish();
}
var compiledWriters = /* @__PURE__ */ new WeakMap();
function compiledWriter(desc) {
  let compiled = compiledWriters.get(desc);
  return compiled === void 0 && (compiled = compileMessage2(desc)), compiled;
}
function compileMessage2(desc) {
  let typeName = desc.typeName, sortedFields = desc.fields.concat().sort((a, b) => a.number - b.number), foreignField = sortedFields[0], fieldWriters = [], compiled = (writer, opts, message) => {
    if (message.$typeName !== typeName && foreignField !== void 0)
      throw new FieldError(foreignField, `cannot use ${foreignField} with message ${message.$typeName}`, "ForeignFieldError");
    for (let i = 0; i < fieldWriters.length; i++)
      fieldWriters[i](writer, opts, message);
    let unknown = message.$unknown;
    if (unknown !== void 0 && opts.writeUnknownFields)
      for (let i = 0; i < unknown.length; i++) {
        let { no, wireType, data } = unknown[i];
        writer.tag(no, wireType).raw(data);
      }
  };
  compiledWriters.set(desc, compiled);
  for (let field of sortedFields)
    fieldWriters.push(compileField(field));
  return compiled;
}
function compileField(field) {
  switch (field.fieldKind) {
    case "message":
    case "scalar":
    case "enum":
      return compileSingularField(field);
    case "list":
      return compileListField(field);
    case "map":
      return compileMapField(field);
  }
}
function compileSingularField(field) {
  let writeValue = compileSingularValue(field), localName = field.localName;
  if (field.oneof) {
    let oneofLocalName = field.oneof.localName;
    return (writer, opts, message) => {
      let oneof = message[oneofLocalName];
      oneof.case === localName && writeValue(writer, opts, oneof.value);
    };
  }
  if (field.presence != IMPLICIT3) {
    let requiredError = field.presence == LEGACY_REQUIRED2 ? `cannot encode ${field} to binary: required field not set` : void 0;
    return (writer, opts, message) => {
      let value = message[localName];
      if (value !== void 0 && Object.prototype.hasOwnProperty.call(message, localName))
        writeValue(writer, opts, value);
      else if (requiredError !== void 0)
        throw new Error(requiredError);
    };
  }
  if (field.fieldKind == "enum") {
    let zero = field.enum.values[0].number;
    return (writer, opts, message) => {
      let value = message[localName];
      value !== zero && writeValue(writer, opts, value);
    };
  }
  switch (field.scalar) {
    case ScalarType.BOOL:
      return (writer, opts, message) => {
        let value = message[localName];
        value !== !1 && writeValue(writer, opts, value);
      };
    case ScalarType.STRING:
      return (writer, opts, message) => {
        let value = message[localName];
        value !== "" && writeValue(writer, opts, value);
      };
    case ScalarType.BYTES:
      return (writer, opts, message) => {
        let value = message[localName];
        (!(value instanceof Uint8Array) || value.byteLength > 0) && writeValue(writer, opts, value);
      };
    case ScalarType.DOUBLE:
    case ScalarType.FLOAT:
      return (writer, opts, message) => {
        let value = message[localName];
        Object.is(value, 0) || writeValue(writer, opts, value);
      };
    default:
      return (writer, opts, message) => {
        let value = message[localName];
        value != 0 && writeValue(writer, opts, value);
      };
  }
}
function compileSingularValue(field) {
  switch (field.fieldKind) {
    case "message": {
      let { toMessage } = localMessageMapper(field), writeChild = compileChildWriter(field);
      return (writer, opts, value) => {
        writeChild(writer, opts, toMessage(value));
      };
    }
    case "scalar":
    case "enum": {
      let scalarType = field.fieldKind == "enum" ? ScalarType.INT32 : field.scalar, fieldNo = field.number, wireType = writeTypeOfScalar(scalarType), writeScalar = compileScalarValue(scalarType, field.parent.typeName, field.name);
      return (writer, opts, value) => {
        writer.tag(fieldNo, wireType), writeScalar(writer, value);
      };
    }
  }
}
function compileListField(field) {
  let localName = field.localName, fieldNo = field.number;
  switch (field.listKind) {
    case "message": {
      let { toMessage } = localMessageMapper(field), writeChild = compileChildWriter(field);
      return (writer, opts, message) => {
        let items = message[localName];
        for (let i = 0; i < items.length; i++)
          writeChild(writer, opts, toMessage(items[i]));
      };
    }
    case "scalar":
    case "enum": {
      let scalarType = field.listKind == "enum" ? ScalarType.INT32 : field.scalar, writeScalar = compileScalarValue(scalarType, field.parent.typeName, field.name);
      if (field.packed)
        return (writer, opts, message) => {
          let items = message[localName];
          if (items.length != 0) {
            writer.tag(fieldNo, WireType.LengthDelimited).fork();
            for (let i = 0; i < items.length; i++)
              writeScalar(writer, items[i]);
            writer.join();
          }
        };
      let wireType = writeTypeOfScalar(scalarType);
      return (writer, opts, message) => {
        let items = message[localName];
        for (let i = 0; i < items.length; i++)
          writer.tag(fieldNo, wireType), writeScalar(writer, items[i]);
      };
    }
  }
}
function compileMapField(field) {
  let localName = field.localName, fieldNo = field.number, writeKey = compileMapKey(field);
  if (field.mapKind == "message") {
    let { toMessage } = localMessageMapper(field), writeMessage = compiledWriter(field.message);
    return (writer, opts, message) => {
      let record = message[localName], keys = Object.keys(record);
      for (let i = 0; i < keys.length; i++) {
        let key2 = keys[i];
        writer.tag(fieldNo, WireType.LengthDelimited).fork(), writeKey(writer, key2), writer.tag(2, WireType.LengthDelimited).fork(), writeMessage(writer, opts, toMessage(record[key2])), writer.join(), writer.join();
      }
    };
  }
  let scalarType = field.mapKind == "enum" ? ScalarType.INT32 : field.scalar, valueWireType = writeTypeOfScalar(scalarType), writeScalar = compileScalarValue(scalarType, field.parent.typeName, field.name);
  return (writer, opts, message) => {
    let record = message[localName], keys = Object.keys(record);
    for (let i = 0; i < keys.length; i++) {
      let key2 = keys[i];
      writer.tag(fieldNo, WireType.LengthDelimited).fork(), writeKey(writer, key2), writer.tag(2, valueWireType), writeScalar(writer, record[key2]), writer.join();
    }
  };
}
function compileMapKey(field) {
  let wireType = writeTypeOfScalar(field.mapKey), writeScalar = compileScalarValue(field.mapKey, field.parent.typeName, field.name), convertKey = compileMapKeyConverter(field.mapKey);
  return (writer, key2) => {
    writer.tag(1, wireType), writeScalar(writer, convertKey(key2));
  };
}
function compileMapKeyConverter(type) {
  switch (type) {
    case ScalarType.STRING:
      return (key2) => key2;
    case ScalarType.BOOL:
      return (key2) => key2 === "true" ? !0 : key2 === "false" ? !1 : key2;
    case ScalarType.UINT64:
    case ScalarType.FIXED64:
      return (key2) => {
        try {
          return protoInt64.uParse(key2);
        } catch {
          return key2;
        }
      };
    case ScalarType.INT64:
    case ScalarType.SFIXED64:
    case ScalarType.SINT64:
      return (key2) => {
        try {
          return protoInt64.parse(key2);
        } catch {
          return key2;
        }
      };
    default:
      return (key2) => {
        let n = Number.parseInt(key2);
        return Number.isFinite(n) ? n : key2;
      };
  }
}
function compileScalarValue(type, messageName, fieldName) {
  let writeScalar = compileScalarWrite(type);
  return (writer, value) => {
    try {
      writeScalar(writer, value);
    } catch (e) {
      throw e instanceof Error ? new Error(`cannot encode field ${messageName}.${fieldName} to binary: ${e.message}`) : e;
    }
  };
}
function compileScalarWrite(type) {
  switch (type) {
    case ScalarType.STRING:
      return (writer, value) => writer.string(value);
    case ScalarType.BOOL:
      return (writer, value) => writer.bool(value);
    case ScalarType.DOUBLE:
      return (writer, value) => writer.double(value);
    case ScalarType.FLOAT:
      return (writer, value) => writer.float(value);
    case ScalarType.INT32:
      return (writer, value) => writer.int32(value);
    case ScalarType.INT64:
      return (writer, value) => writer.int64(value);
    case ScalarType.UINT64:
      return (writer, value) => writer.uint64(value);
    case ScalarType.FIXED64:
      return (writer, value) => writer.fixed64(value);
    case ScalarType.BYTES:
      return (writer, value) => writer.bytes(value);
    case ScalarType.FIXED32:
      return (writer, value) => writer.fixed32(value);
    case ScalarType.SFIXED32:
      return (writer, value) => writer.sfixed32(value);
    case ScalarType.SFIXED64:
      return (writer, value) => writer.sfixed64(value);
    case ScalarType.SINT64:
      return (writer, value) => writer.sint64(value);
    case ScalarType.UINT32:
      return (writer, value) => writer.uint32(value);
    case ScalarType.SINT32:
      return (writer, value) => writer.sint32(value);
  }
}
function compileChildWriter(field) {
  let fieldNo = field.number, writeMessage = compiledWriter(field.message);
  return field.delimitedEncoding ? (writer, opts, child) => {
    writer.tag(fieldNo, WireType.StartGroup), writeMessage(writer, opts, child), writer.tag(fieldNo, WireType.EndGroup);
  } : (writer, opts, child) => {
    writer.tag(fieldNo, WireType.LengthDelimited).fork(), writeMessage(writer, opts, child), writer.join();
  };
}
function writeTypeOfScalar(type) {
  switch (type) {
    case ScalarType.BYTES:
    case ScalarType.STRING:
      return WireType.LengthDelimited;
    case ScalarType.DOUBLE:
    case ScalarType.FIXED64:
    case ScalarType.SFIXED64:
      return WireType.Bit64;
    case ScalarType.FIXED32:
    case ScalarType.SFIXED32:
    case ScalarType.FLOAT:
      return WireType.Bit32;
    default:
      return WireType.Varint;
  }
}

// lib/browser_threading.ts
var key = /* @__PURE__ */ Symbol.for("or-tools-wasm.single-thread-warning"), host = globalThis, state = () => host[key] ?? (host[key] = { enabled: !0, printed: !1 });
function isSingleThreadedBrowser() {
  return typeof globalThis.crossOriginIsolated == "boolean" && (globalThis.crossOriginIsolated !== !0 || typeof globalThis.SharedArrayBuffer != "function");
}
function warnSingleThreadedBrowser() {
  if (typeof document > "u") return;
  let notice = state();
  if (!(!isSingleThreadedBrowser() || !notice.enabled || notice.printed)) {
    notice.printed = !0;
    try {
      console.warn("OR-Tools WASM is running with one solver thread because cross-origin isolation is unavailable. Automatic execution runs directly and may block the UI. Enable COOP/COEP headers for parallel solving and shared worker callbacks/cancellation. To hide this warning, call setSingleThreadWarningEnabled(false).");
    } catch {
    }
  }
}

// lib/generated/bridge/job_pb.ts
var file_job = /* @__PURE__ */ fileDesc("Cglqb2IucHJvdG8SFm9ydG9vbHNfd2FzbS5icmlkZ2UudjEi7gIKE1NvbHZlckJyaWRnZVJlcXVlc3QSEgoKcmVxdWVzdF9pZBgBIAEoDRIOCgZzb2x2ZXIYAiABKAkSQAoJcmVzb3VyY2VzGAMgASgLMi0ub3J0b29sc193YXNtLmJyaWRnZS52MS5Tb2x2ZXJSZXNvdXJjZVJlcXVlc3QSGQoPZXhlY3V0ZV9wYXlsb2FkGAogASgMSAASPQoGY2FuY2VsGAsgASgLMisub3J0b29sc193YXNtLmJyaWRnZS52MS5Tb2x2ZXJDYW5jZWxSZXF1ZXN0SAASQwoJaW50ZXJydXB0GAwgASgLMi4ub3J0b29sc193YXNtLmJyaWRnZS52MS5Tb2x2ZXJJbnRlcnJ1cHRSZXF1ZXN0SAASRQoOY2FsbGJhY2tfcmVwbHkYDSABKAsyKy5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlNvbHZlckNhbGxiYWNrUmVwbHlIAEILCglvcGVyYXRpb24iKAoVU29sdmVyUmVzb3VyY2VSZXF1ZXN0Eg8KB3RocmVhZHMYASABKA0iMAoTU29sdmVyQ2FuY2VsUmVxdWVzdBIZChF0YXJnZXRfcmVxdWVzdF9pZBgBIAEoDSIzChZTb2x2ZXJJbnRlcnJ1cHRSZXF1ZXN0EhkKEXRhcmdldF9yZXF1ZXN0X2lkGAEgASgNIjEKFFNvbHZlckpvYkludGVycnVwdGVkEhkKEXRhcmdldF9yZXF1ZXN0X2lkGAEgASgNIj0KFVNvbHZlckNhbGxiYWNrUmVxdWVzdBITCgtjYWxsYmFja19pZBgBIAEoBBIPCgdwYXlsb2FkGAIgASgMIkoKE1NvbHZlckNhbGxiYWNrUmVwbHkSEwoLY2FsbGJhY2tfaWQYASABKAQSDwoHcGF5bG9hZBgCIAEoDBINCgVlcnJvchgDIAEoCSKiBAoUU29sdmVyQnJpZGdlUmVzcG9uc2USEgoKcmVxdWVzdF9pZBgBIAEoDRIOCgZzb2x2ZXIYAiABKAkSDgoGam9iX2lkGAMgASgEEhMKC3NlcXVlbmNlX2lkGAQgASgEEjkKBnN0YXR1cxgKIAEoCzInLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuU29sdmVySm9iU3RhdHVzSAASOwoHZmFpbHVyZRgLIAEoCzIoLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuU29sdmVySm9iRmFpbHVyZUgAEhcKDWV2ZW50X3BheWxvYWQYDCABKAxIABIYCg5yZXN1bHRfcGF5bG9hZBgNIAEoDEgAEj8KCWNhbmNlbGxlZBgOIAEoCzIqLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuU29sdmVySm9iQ2FuY2VsbGVkSAASOgoFcmVhZHkYDyABKAsyKS5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlNvbHZlcldvcmtlclJlYWR5SAASQwoLaW50ZXJydXB0ZWQYECABKAsyLC5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlNvbHZlckpvYkludGVycnVwdGVkSAASSQoQY2FsbGJhY2tfcmVxdWVzdBgRIAEoCzItLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuU29sdmVyQ2FsbGJhY2tSZXF1ZXN0SABCCQoHcGF5bG9hZCITChFTb2x2ZXJXb3JrZXJSZWFkeSIvChJTb2x2ZXJKb2JDYW5jZWxsZWQSGQoRdGFyZ2V0X3JlcXVlc3RfaWQYASABKA0iUwoQU29sdmVyRXZlbnRCYXRjaBI/CglyZXNwb25zZXMYASADKAsyLC5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlNvbHZlckJyaWRnZVJlc3BvbnNlIs0BCg9Tb2x2ZXJKb2JTdGF0dXMSEgoKcmVxdWVzdF9pZBgBIAEoDRIOCgZzb2x2ZXIYAiABKAkSNQoFc3RhdGUYAyABKA4yJi5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlNvbHZlckpvYlN0YXRlEhUKDWNyZWF0ZWRfYXRfbXMYBCABKAQSFQoNc3RhcnRlZF9hdF9tcxgFIAEoBBIZChFhbGxvY2F0ZWRfdGhyZWFkcxgGIAEoDRIWCg5xdWV1ZV9wb3NpdGlvbhgHIAEoDSKiAQoQU29sdmVySm9iRmFpbHVyZRISCgpyZXF1ZXN0X2lkGAEgASgNEg4KBnNvbHZlchgCIAEoCRI3CgRraW5kGAMgASgOMikub3J0b29sc193YXNtLmJyaWRnZS52MS5Tb2x2ZXJGYWlsdXJlS2luZBIPCgdtZXNzYWdlGAQgASgJEg0KBXRyYWNlGAUgASgJEhEKCXJldHJ5YWJsZRgGIAEoCCqKAgoOU29sdmVySm9iU3RhdGUSIAocU09MVkVSX0pPQl9TVEFURV9VTlNQRUNJRklFRBAAEhsKF1NPTFZFUl9KT0JfU1RBVEVfUVVFVUVEEAESHQoZU09MVkVSX0pPQl9TVEFURV9TVEFSVElORxACEhwKGFNPTFZFUl9KT0JfU1RBVEVfUlVOTklORxADEh8KG1NPTFZFUl9KT0JfU1RBVEVfQ0FOQ0VMTElORxAEEh4KGlNPTFZFUl9KT0JfU1RBVEVfQ0FOQ0VMTEVEEAUSHgoaU09MVkVSX0pPQl9TVEFURV9TVUNDRUVERUQQBhIbChdTT0xWRVJfSk9CX1NUQVRFX0ZBSUxFRBAHKucDChFTb2x2ZXJGYWlsdXJlS2luZBIjCh9TT0xWRVJfRkFJTFVSRV9LSU5EX1VOU1BFQ0lGSUVEEAASJgoiU09MVkVSX0ZBSUxVUkVfS0lORF9FWEVDVVRPUl9FUlJPUhABEioKJlNPTFZFUl9GQUlMVVJFX0tJTkRfUlVOVElNRV9MT0FEX0VSUk9SEAISJAogU09MVkVSX0ZBSUxVUkVfS0lORF9XT1JLRVJfQ1JBU0gQAxIrCidTT0xWRVJfRkFJTFVSRV9LSU5EX1NFUlZFUl9ESVNDT05ORUNURUQQBBIfChtTT0xWRVJfRkFJTFVSRV9LSU5EX1RJTUVPVVQQBRIhCh1TT0xWRVJfRkFJTFVSRV9LSU5EX0NBTkNFTExFRBAGEiAKHFNPTFZFUl9GQUlMVVJFX0tJTkRfSU5URVJOQUwQBxInCiNTT0xWRVJfRkFJTFVSRV9LSU5EX0lOVkFMSURfUkVRVUVTVBAIEicKI1NPTFZFUl9GQUlMVVJFX0tJTkRfVU5BVVRIRU5USUNBVEVEEAkSIgoeU09MVkVSX0ZBSUxVUkVfS0lORF9RVUVVRV9GVUxMEAoSKgomU09MVkVSX0ZBSUxVUkVfS0lORF9VTlNVUFBPUlRFRF9TT0xWRVIQC2IGcHJvdG8z"), SolverBridgeRequestSchema = /* @__PURE__ */ messageDesc(file_job, 0);
var SolverBridgeResponseSchema = /* @__PURE__ */ messageDesc(file_job, 7), SolverWorkerReadySchema = /* @__PURE__ */ messageDesc(file_job, 8), SolverJobCancelledSchema = /* @__PURE__ */ messageDesc(file_job, 9);
var SolverJobStatusSchema = /* @__PURE__ */ messageDesc(file_job, 11), SolverJobFailureSchema = /* @__PURE__ */ messageDesc(file_job, 12), SolverJobState = /* @__PURE__ */ ((SolverJobState3) => (SolverJobState3[SolverJobState3.UNSPECIFIED = 0] = "UNSPECIFIED", SolverJobState3[SolverJobState3.QUEUED = 1] = "QUEUED", SolverJobState3[SolverJobState3.STARTING = 2] = "STARTING", SolverJobState3[SolverJobState3.RUNNING = 3] = "RUNNING", SolverJobState3[SolverJobState3.CANCELLING = 4] = "CANCELLING", SolverJobState3[SolverJobState3.CANCELLED = 5] = "CANCELLED", SolverJobState3[SolverJobState3.SUCCEEDED = 6] = "SUCCEEDED", SolverJobState3[SolverJobState3.FAILED = 7] = "FAILED", SolverJobState3))(SolverJobState || {});
var SolverFailureKind = /* @__PURE__ */ ((SolverFailureKind3) => (SolverFailureKind3[SolverFailureKind3.UNSPECIFIED = 0] = "UNSPECIFIED", SolverFailureKind3[SolverFailureKind3.EXECUTOR_ERROR = 1] = "EXECUTOR_ERROR", SolverFailureKind3[SolverFailureKind3.RUNTIME_LOAD_ERROR = 2] = "RUNTIME_LOAD_ERROR", SolverFailureKind3[SolverFailureKind3.WORKER_CRASH = 3] = "WORKER_CRASH", SolverFailureKind3[SolverFailureKind3.SERVER_DISCONNECTED = 4] = "SERVER_DISCONNECTED", SolverFailureKind3[SolverFailureKind3.TIMEOUT = 5] = "TIMEOUT", SolverFailureKind3[SolverFailureKind3.CANCELLED = 6] = "CANCELLED", SolverFailureKind3[SolverFailureKind3.INTERNAL = 7] = "INTERNAL", SolverFailureKind3[SolverFailureKind3.INVALID_REQUEST = 8] = "INVALID_REQUEST", SolverFailureKind3[SolverFailureKind3.UNAUTHENTICATED = 9] = "UNAUTHENTICATED", SolverFailureKind3[SolverFailureKind3.QUEUE_FULL = 10] = "QUEUE_FULL", SolverFailureKind3[SolverFailureKind3.UNSUPPORTED_SOLVER = 11] = "UNSUPPORTED_SOLVER", SolverFailureKind3))(SolverFailureKind || {});

// lib/solver_bridge.ts
function decodeSolverBridgeRequest(bytes) {
  return fromBinary(SolverBridgeRequestSchema, bytes);
}
function encodeSolverBridgeEvent(requestId, solver, payload, jobId = 0n, sequenceId = 0n) {
  return toBinary(SolverBridgeResponseSchema, create(SolverBridgeResponseSchema, {
    requestId,
    solver,
    jobId,
    sequenceId,
    payload: { case: "eventPayload", value: payload }
  }));
}
function encodeSolverBridgeResult(requestId, solver, payload, jobId = 0n, sequenceId = 0n) {
  return toBinary(SolverBridgeResponseSchema, create(SolverBridgeResponseSchema, {
    requestId,
    solver,
    jobId,
    sequenceId,
    payload: { case: "resultPayload", value: payload }
  }));
}
function encodeSolverBridgeStatus(requestId, solver, status, jobId = 0n, sequenceId = 0n) {
  return toBinary(SolverBridgeResponseSchema, create(SolverBridgeResponseSchema, {
    requestId,
    solver,
    jobId,
    sequenceId,
    payload: { case: "status", value: status }
  }));
}
function encodeSolverBridgeFailure(requestId, solver, failure, jobId = 0n, sequenceId = 0n) {
  return toBinary(SolverBridgeResponseSchema, create(SolverBridgeResponseSchema, {
    requestId,
    solver,
    jobId,
    sequenceId,
    payload: { case: "failure", value: failure }
  }));
}
function encodeSolverBridgeCancelled(requestId, solver, targetRequestId, jobId = 0n, sequenceId = 0n) {
  return toBinary(SolverBridgeResponseSchema, create(SolverBridgeResponseSchema, {
    requestId,
    solver,
    jobId,
    sequenceId,
    payload: {
      case: "cancelled",
      value: create(SolverJobCancelledSchema, { targetRequestId })
    }
  }));
}
function encodeSolverBridgeReady(solver) {
  return toBinary(SolverBridgeResponseSchema, create(SolverBridgeResponseSchema, {
    solver,
    payload: {
      case: "ready",
      value: create(SolverWorkerReadySchema)
    }
  }));
}

// lib/solver_executor.ts
var SolverJobState2 = SolverJobState, SolverFailureKind2 = SolverFailureKind, SolverExecutorBusyError = class extends Error {
  constructor(solver) {
    super(`${solver} executor already has an active job.`), this.name = "SolverExecutorBusyError";
  }
};
var SolverCallbackTransportError = class extends Error {
  constructor(message) {
    super(message), this.name = "SolverCallbackTransportError";
  }
};
function createSolverJobStatusEvent(solver, requestId, state2, createdAtMs, startedAtMs = 0n, allocatedThreads = 0, queuePosition = 0) {
  return {
    type: "status",
    status: create(SolverJobStatusSchema, {
      requestId,
      solver,
      state: state2,
      createdAtMs,
      startedAtMs,
      allocatedThreads,
      queuePosition
    })
  };
}
function createSolverFailureEvent(solver, requestId, message, kind = SolverFailureKind2.INTERNAL, trace = "", retryable = !1) {
  return {
    type: "failure",
    failure: create(SolverJobFailureSchema, {
      requestId,
      solver,
      kind,
      message,
      trace,
      retryable
    })
  };
}
function trackPendingEvent(pending, result, onFailure) {
  if (result === void 0) return;
  let tracked = Promise.resolve(result).then(
    () => {
      pending.delete(tracked);
    },
    (error) => {
      pending.delete(tracked), onFailure(error);
    }
  );
  pending.add(tracked);
}

// lib/solver_worker.ts
var WORKER_CALLBACK_REPLY_CHUNK_SIZE = 65536, CALLBACK_REPLY_TIMEOUT_MS = 3e4;
function isJobEvent(event) {
  if (!event || typeof event != "object" || !("type" in event)) return !1;
  let type = event.type;
  return type === "status" || type === "failure";
}
function installSolverWorker(scope, executor, codec, options = {}) {
  let jobs = /* @__PURE__ */ new Map(), post = (bytes) => scope.postMessage(bytes, [bytes.buffer]);
  scope.onmessage = async (message) => {
    let requestId = 0, failureSent = !1;
    try {
      let outer = decodeSolverBridgeRequest(message.data);
      if (requestId = outer.requestId, outer.solver !== codec.solver)
        throw new Error(`${codec.label} worker received request for solver ${outer.solver}.`);
      if (outer.operation.case === "cancel") {
        let targetRequestId = outer.operation.value.targetRequestId;
        await jobs.get(targetRequestId)?.cancel(), post(encodeSolverBridgeCancelled(requestId, codec.solver, targetRequestId));
        return;
      }
      if (outer.operation.case !== "executePayload")
        throw new Error(`${codec.label} worker request has no operation.`);
      let job = executor.execute(codec.decodeRequest(outer.operation.value), {
        onCallback: (payload) => {
          if (isSingleThreadedBrowser()) throw new SolverCallbackTransportError(
            'Worker callbacks require cross-origin isolation. Use executor: "direct" for callbacks without COOP/COEP headers.'
          );
          let reply = new SharedArrayBuffer(12 + WORKER_CALLBACK_REPLY_CHUNK_SIZE), control = new Int32Array(reply, 0, 3);
          scope.postMessage({ type: "callback", requestId, payload, reply }, []);
          let bytes, offset = 0;
          do {
            if (Atomics.wait(control, 0, 0, CALLBACK_REPLY_TIMEOUT_MS) === "timed-out")
              throw Atomics.store(control, 0, -2), Atomics.notify(control, 0), new SolverCallbackTransportError("Solver callback reply timed out.");
            if (Atomics.load(control, 0) === -2) throw new SolverCallbackTransportError("Solver callback transport failed or was terminated.");
            if (Atomics.load(control, 0) !== 1) throw new Error("Solver callback handler failed.");
            bytes ?? (bytes = new Uint8Array(Atomics.load(control, 2)));
            let count = Atomics.load(control, 1);
            bytes.set(new Uint8Array(reply, 12, count), offset), offset += count, Atomics.store(control, 0, offset === bytes.length ? 2 : 0), Atomics.notify(control, 0);
          } while (offset < bytes.length);
          return bytes;
        },
        onEvent: async (event) => {
          if (isJobEvent(event)) {
            event.type === "status" ? post(encodeSolverBridgeStatus(requestId, codec.solver, event.status)) : (failureSent = !0, post(encodeSolverBridgeFailure(requestId, codec.solver, event.failure)));
            return;
          }
          if (!codec.encodeEvent)
            throw new Error(`${codec.label} executor emitted an unsupported solver event.`);
          post(encodeSolverBridgeEvent(requestId, codec.solver, codec.encodeEvent(event)));
        }
      });
      jobs.set(requestId, job);
      try {
        let result = await job.result;
        post(encodeSolverBridgeResult(requestId, codec.solver, codec.encodeResult(result)));
      } finally {
        jobs.delete(requestId);
      }
    } catch (error) {
      if (failureSent) return;
      let failure = create(SolverJobFailureSchema, {
        requestId,
        solver: codec.solver,
        kind: 3 /* WORKER_CRASH */,
        message: error instanceof Error ? error.message : String(error),
        trace: error instanceof Error ? error.stack ?? "" : "",
        retryable: !0
      });
      post(encodeSolverBridgeFailure(requestId, codec.solver, failure));
    }
  }, (async () => {
    options.cancellation && !isSingleThreadedBrowser() && scope.postMessage({
      type: "shared-cancellation",
      ...await options.cancellation()
    }, []), post(encodeSolverBridgeReady(codec.solver));
  })().catch((error) => {
    setTimeout(() => {
      throw error;
    }, 0);
  });
}

// lib/runtime_loader_core.ts
function isJspiSupported() {
  return typeof globalThis.WebAssembly?.promising == "function";
}
function preferredRuntimeFlavor() {
  return isJspiSupported() ? "jspi" : "asyncify";
}
function createRuntimeLoader(adapter) {
  let modulePromises = {}, selectedFlavor = null;
  function selectRuntimeFlavor() {
    return selectedFlavor || (selectedFlavor = preferredRuntimeFlavor(), adapter.logFlavorSelection && console.log(
      selectedFlavor === "jspi" ? "JSPI is supported. Using JSPI runtime." : "Using Asyncify runtime."
    ), selectedFlavor);
  }
  async function createRuntime(runtimeName, resolveAsset2, flavor = selectRuntimeFlavor()) {
    let key2 = `${runtimeName}:${flavor}`;
    modulePromises[key2] ?? (modulePromises[key2] = (async () => {
      let asset = await resolveAsset2(flavor);
      try {
        let createModule = await adapter.loadFactory(asset.jsUrl), moduleOverrides = {
          locateFile: asset.locateFile,
          noExitRuntime: !0
        };
        return asset.wasmBinary && (moduleOverrides.wasmBinary = asset.wasmBinary), asset.mainScriptUrlOrBlob && (moduleOverrides.mainScriptUrlOrBlob = asset.mainScriptUrlOrBlob), await createModule(moduleOverrides);
      } finally {
        asset.cleanupGlobalState?.();
      }
    })());
    let loading = modulePromises[key2];
    try {
      return await loading;
    } catch (error) {
      throw modulePromises[key2] === loading && delete modulePromises[key2], error;
    }
  }
  async function terminateLoadedRuntimeThreads2() {
    let loadedModules = Object.entries(modulePromises), modules = await Promise.allSettled(loadedModules.map(([, module]) => module));
    try {
      for (let moduleResult of modules) {
        if (moduleResult.status !== "fulfilled") continue;
        let module = moduleResult.value;
        try {
          Object.prototype.hasOwnProperty.call(module, "PThread") && module.PThread?.terminateAllThreads?.();
        } catch (error) {
          if (!String(error).includes("PThread")) throw error;
        }
      }
    } finally {
      for (let [key2, loading] of loadedModules)
        modulePromises[key2] === loading && delete modulePromises[key2];
    }
  }
  return {
    terminateLoadedRuntimeThreads: terminateLoadedRuntimeThreads2,
    loadRuntime: createRuntime
  };
}

// lib/runtime_loader.ts
var loader = createRuntimeLoader({
  logFlavorSelection: !0,
  async loadFactory(runtimeUrl) {
    let { default: createModule } = await import(
      /* webpackIgnore: true */
      /* @vite-ignore */
      runtimeUrl
    );
    return createModule;
  }
}), terminateLoadedRuntimeThreads = loader.terminateLoadedRuntimeThreads;
function loadBrowserRuntime(name, resolveAsset2, flavor) {
  return loader.loadRuntime(name, (selectedFlavor) => {
    warnSingleThreadedBrowser();
    let asset = resolveAsset2(selectedFlavor), baseName = selectedFlavor === "asyncify" ? `${name}_asyncify` : name;
    return {
      jsUrl: asset.jsUrl,
      // Let Emscripten compile the response as it streams instead of buffering it.
      locateFile: (file) => file === `${baseName}.wasm` ? asset.wasmUrl : file === `${baseName}.js` ? asset.jsUrl : file,
      mainScriptUrlOrBlob: asset.jsUrl
    };
  }, flavor);
}

// lib/runtime/routing.ts
function resolveAsset(flavor) {
  return flavor === "jspi" ? {
    jsUrl: new URL("../../wasm/routing_runtime.js", import.meta.url).href,
    wasmUrl: new URL("../../wasm/routing_runtime.wasm", import.meta.url).href
  } : {
    jsUrl: new URL("../../wasm/routing_runtime_asyncify.js", import.meta.url).href,
    wasmUrl: new URL("../../wasm/routing_runtime_asyncify.wasm", import.meta.url).href
  };
}
var loadRoutingRuntime = () => loadBrowserRuntime("routing_runtime", resolveAsset);

// lib/wasm_runtime_lock.ts
async function withWasmRuntimeLock(module, run) {
  let previous = module.__ortoolsNativeCallTail ?? Promise.resolve(), release, current = new Promise((resolve) => {
    release = resolve;
  });
  module.__ortoolsNativeCallTail = current, await previous;
  try {
    return await run();
  } finally {
    release(), module.__ortoolsNativeCallTail === current && delete module.__ortoolsNativeCallTail;
  }
}

// lib/wasm_memory.ts
function allocateWasm(module, size) {
  let pointer = module._malloc(size);
  if (!pointer) throw new Error("Could not allocate WASM memory.");
  return pointer;
}
function allocateWasmBytes(module, bytes, minimumSize = 0) {
  let size = Math.max(bytes?.length ?? 0, minimumSize);
  if (!size) return 0;
  let pointer = allocateWasm(module, size);
  try {
    return bytes && module.HEAPU8.set(bytes, pointer), pointer;
  } catch (error) {
    throw module._free(pointer), error;
  }
}
async function withWasmAllocations(module, use) {
  let pointers = [];
  try {
    return await use((bytes, minimumSize) => {
      let pointer = allocateWasmBytes(module, bytes, minimumSize);
      return pointer && pointers.push(pointer), pointer;
    });
  } finally {
    for (let pointer of pointers) module._free(pointer);
  }
}
async function withWasmCString(module, value, use) {
  let pointer = allocateWasmBytes(
    module,
    new TextEncoder().encode(`${value}\0`)
  );
  try {
    return await use(pointer);
  } finally {
    module._free(pointer);
  }
}

// lib/int64.ts
var INT64_MIN = -9223372036854775808n, INT64_MAX = 9223372036854775807n;
function toInt64(value, label = "integer") {
  let exact;
  if (typeof value == "number") {
    if (!Number.isSafeInteger(value))
      throw new RangeError(`${label} must be a safe integer or bigint, got ${value}`);
    exact = BigInt(value);
  } else if (typeof value == "bigint")
    exact = value;
  else
    throw new TypeError(`${label} must be a safe integer or bigint`);
  if (exact < INT64_MIN || exact > INT64_MAX)
    throw new RangeError(`${label} is outside signed int64 range: ${exact}`);
  return exact;
}
function toIndex(value, label = "index", maximum = Number.MAX_SAFE_INTEGER) {
  let exact = toInt64(value, label);
  if (exact < 0n || exact > BigInt(maximum))
    throw new RangeError(`${label} is outside range 0..${maximum}: ${exact}`);
  return Number(exact);
}

// lib/generated/bridge/routing_pb.ts
var file_routing = /* @__PURE__ */ fileDesc("Cg1yb3V0aW5nLnByb3RvEhZvcnRvb2xzX3dhc20uYnJpZGdlLnYxIloKDVJvdXRpbmdNYXRyaXgSDgoGdmFsdWVzGAEgAygDEhEKCWRpbWVuc2lvbhgCIAEoBRIXCg9yb3V0aW5nX2luZGljZXMYAyABKAgSDQoFdW5hcnkYBCABKAgiqAEKE1JvdXRpbmdBZGREaW1lbnNpb24SPQoOdHJhbnNpdF9tYXRyaXgYASABKAsyJS5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdNYXRyaXgSEQoJc2xhY2tfbWF4GAIgASgDEhAKCGNhcGFjaXR5GAMgASgDEh8KF2ZpeF9zdGFydF9jdW11bF90b196ZXJvGAQgASgIEgwKBG5hbWUYBSABKAkivQEKJlJvdXRpbmdBZGREaW1lbnNpb25XaXRoVmVoaWNsZUNhcGFjaXR5Ej0KDnRyYW5zaXRfbWF0cml4GAEgASgLMiUub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nTWF0cml4EhEKCXNsYWNrX21heBgCIAEoAxISCgpjYXBhY2l0aWVzGAMgAygDEh8KF2ZpeF9zdGFydF9jdW11bF90b196ZXJvGAQgASgIEgwKBG5hbWUYBSABKAkivQEKJlJvdXRpbmdBZGREaW1lbnNpb25XaXRoVmVoaWNsZVRyYW5zaXRzEj8KEHRyYW5zaXRfbWF0cmljZXMYASADKAsyJS5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdNYXRyaXgSEQoJc2xhY2tfbWF4GAIgASgDEhAKCGNhcGFjaXR5GAMgASgDEh8KF2ZpeF9zdGFydF9jdW11bF90b196ZXJvGAQgASgIEgwKBG5hbWUYBSABKAkiyQEKMFJvdXRpbmdBZGREaW1lbnNpb25XaXRoVmVoaWNsZVRyYW5zaXRBbmRDYXBhY2l0eRI/ChB0cmFuc2l0X21hdHJpY2VzGAEgAygLMiUub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nTWF0cml4EhEKCXNsYWNrX21heBgCIAEoAxISCgpjYXBhY2l0aWVzGAMgAygDEh8KF2ZpeF9zdGFydF9jdW11bF90b196ZXJvGAQgASgIEgwKBG5hbWUYBSABKAkiNgoeUm91dGluZ1BpZWNld2lzZUxpbmVhckZ1bmN0aW9uEgkKAXgYASADKAMSCQoBeRgCIAMoAyKSAQobUm91dGluZ1N0YXRlRGVwZW5kZW50TWF0cml4EhQKDGRvbWFpbl9zdGFydBgBIAEoAxISCgpkb21haW5fZW5kGAIgASgDEkkKCWZ1bmN0aW9ucxgDIAMoCzI2Lm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ1BpZWNld2lzZUxpbmVhckZ1bmN0aW9uIrYCChxSb3V0aW5nQWRkRGVwZW5kZW50RGltZW5zaW9uEj8KEHRyYW5zaXRfbWF0cmljZXMYASADKAsyJS5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdNYXRyaXgSTwoSZGVwZW5kZW50X21hdHJpY2VzGAIgAygLMjMub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nU3RhdGVEZXBlbmRlbnRNYXRyaXgSGwoOYmFzZV9kaW1lbnNpb24YAyABKAlIAIgBARIRCglzbGFja19tYXgYBCABKAMSEgoKY2FwYWNpdGllcxgFIAMoAxIfChdmaXhfc3RhcnRfY3VtdWxfdG9femVybxgGIAEoCBIMCgRuYW1lGAcgASgJQhEKD19iYXNlX2RpbWVuc2lvbiKTAQobUm91dGluZ0FkZENvbnN0YW50RGltZW5zaW9uEg0KBXZhbHVlGAEgASgDEhAKCGNhcGFjaXR5GAIgASgDEh8KF2ZpeF9zdGFydF9jdW11bF90b196ZXJvGAMgASgIEgwKBG5hbWUYBCABKAkSFgoJc2xhY2tfbWF4GAUgASgDSACIAQFCDAoKX3NsYWNrX21heCJsChlSb3V0aW5nQWRkVmVjdG9yRGltZW5zaW9uEg4KBnZhbHVlcxgBIAMoAxIQCghjYXBhY2l0eRgCIAEoAxIfChdmaXhfc3RhcnRfY3VtdWxfdG9femVybxgDIAEoCBIMCgRuYW1lGAQgASgJIpMBChlSb3V0aW5nQWRkTWF0cml4RGltZW5zaW9uEjUKBm1hdHJpeBgBIAEoCzIlLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ01hdHJpeBIQCghjYXBhY2l0eRgCIAEoAxIfChdmaXhfc3RhcnRfY3VtdWxfdG9femVybxgDIAEoCBIMCgRuYW1lGAQgASgJIikKEVJvdXRpbmdTd2VlcFBvaW50EgkKAXgYASABKAUSCQoBeRgCIAEoBSJUChdSb3V0aW5nU2V0U3dlZXBBcnJhbmdlchI5CgZwb2ludHMYASADKAsyKS5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdTd2VlcFBvaW50IjMKG1JvdXRpbmdPcmRlcmVkQWN0aXZpdHlHcm91cBIUCgxkaXNqdW5jdGlvbnMYASADKAUiugEKFVJvdXRpbmdBZGREaXNqdW5jdGlvbhIPCgdpbmRpY2VzGAEgAygDEhQKB3BlbmFsdHkYAiABKANIAIgBARIcCg9tYXhfY2FyZGluYWxpdHkYAyABKANIAYgBARIiChVwZW5hbHR5X2Nvc3RfYmVoYXZpb3IYBCABKAVIAogBAUIKCghfcGVuYWx0eUISChBfbWF4X2NhcmRpbmFsaXR5QhgKFl9wZW5hbHR5X2Nvc3RfYmVoYXZpb3IiPwobUm91dGluZ0FkZFBpY2t1cEFuZERlbGl2ZXJ5Eg4KBnBpY2t1cBgBIAEoAxIQCghkZWxpdmVyeRgCIAEoAyJbCh9Sb3V0aW5nQWRkUGlja3VwQW5kRGVsaXZlcnlTZXRzEhoKEnBpY2t1cF9kaXNqdW5jdGlvbhgBIAEoBRIcChRkZWxpdmVyeV9kaXNqdW5jdGlvbhgCIAEoBSJeCiBSb3V0aW5nU2V0UGlja3VwVG9EZWxpdmVyeUxpbWl0cxIWCg5kaW1lbnNpb25fbmFtZRgBIAEoCRISCgpwYWlyX2luZGV4GAIgASgFEg4KBmxpbWl0cxgDIAMoAyJCCiNSb3V0aW5nQWRkVmVoaWNsZUVxdWFsaXR5Q29uc3RyYWludBIMCgRsZWZ0GAEgASgDEg0KBXJpZ2h0GAIgASgDIlsKJFJvdXRpbmdBZGRDdW11bExlc3NPckVxdWFsQ29uc3RyYWludBIWCg5kaW1lbnNpb25fbmFtZRgBIAEoCRIMCgRsZWZ0GAIgASgDEg0KBXJpZ2h0GAMgASgDIjUKFFJvdXRpbmdTZXROZXh0VmFsdWVzEg0KBWluZGV4GAEgASgDEg4KBnZhbHVlcxgCIAMoAyI4ChdSb3V0aW5nU2V0VmVoaWNsZVZhbHVlcxINCgVpbmRleBgBIAEoAxIOCgZ2YWx1ZXMYAiADKAUiRAohUm91dGluZ1NldEFsbG93ZWRWZWhpY2xlc0ZvckluZGV4EhAKCHZlaGljbGVzGAEgAygFEg0KBWluZGV4GAIgASgDIlwKFVJvdXRpbmdTZXRTbGFja0JvdW5kcxIWCg5kaW1lbnNpb25fbmFtZRgBIAEoCRINCgVpbmRleBgCIAEoAxINCgVsb3dlchgDIAEoAxINCgV1cHBlchgEIAEoAyI3ChZSb3V0aW5nU2V0QWN0aXZlVmFsdWVzEg0KBWluZGV4GAEgASgDEg4KBnZhbHVlcxgCIAMoBSKkAQoYUm91dGluZ1NldERpbWVuc2lvblZhbHVlEhYKDmRpbWVuc2lvbl9uYW1lGAEgASgJEj8KBGtpbmQYAiABKA4yMS5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdEaW1lbnNpb25WYWx1ZUtpbmQSDQoFdmFsdWUYAyABKAMSFAoHdmVoaWNsZRgEIAEoBUgAiAEBQgoKCF92ZWhpY2xlIlwKFVJvdXRpbmdTZXRDdW11bEJvdW5kcxIWCg5kaW1lbnNpb25fbmFtZRgBIAEoCRINCgVpbmRleBgCIAEoAxINCgVsb3dlchgDIAEoAxINCgV1cHBlchgEIAEoAyJ/ChhSb3V0aW5nQWRkTm9kZVByZWNlZGVuY2USFgoOZGltZW5zaW9uX25hbWUYASABKAkSDQoFZmlyc3QYAiABKAMSDgoGc2Vjb25kGAMgASgDEg4KBm9mZnNldBgEIAEoAxIcChRwZXJmb3JtZWRfY29uc3RyYWludBgFIAEoBSJkChxSb3V0aW5nU2V0U29mdFNwYW5VcHBlckJvdW5kEhYKDmRpbWVuc2lvbl9uYW1lGAEgASgJEg0KBWJvdW5kGAIgASgDEgwKBGNvc3QYAyABKAMSDwoHdmVoaWNsZRgEIAEoBSJxCilSb3V0aW5nU2V0UXVhZHJhdGljQ29zdFNvZnRTcGFuVXBwZXJCb3VuZBIWCg5kaW1lbnNpb25fbmFtZRgBIAEoCRINCgVib3VuZBgCIAEoAxIMCgRjb3N0GAMgASgDEg8KB3ZlaGljbGUYBCABKAUihgEKJFJvdXRpbmdTZXRBcmNDb3N0RXZhbHVhdG9yT2ZWZWhpY2xlcxI9Cg50cmFuc2l0X21hdHJpeBgBIAEoCzIlLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ01hdHJpeBIQCgh2ZWhpY2xlcxgDIAMoBUoECAIQA1IHdmVoaWNsZSJ0ChhSb3V0aW5nU2V0Q3VtdWxTb2Z0Qm91bmQSFgoOZGltZW5zaW9uX25hbWUYASABKAkSDQoFaW5kZXgYAiABKAMSDQoFYm91bmQYAyABKAMSEwoLY29lZmZpY2llbnQYBCABKAMSDQoFbG93ZXIYBSABKAgiMgofUm91dGluZ1NldE1heGltdW1BY3RpdmVWZWhpY2xlcxIPCgdtYXhpbXVtGAEgASgFIjsKGlJvdXRpbmdTZXRGaXhlZFZlaGljbGVDb3N0EgwKBGNvc3QYASABKAMSDwoHdmVoaWNsZRgCIAEoBSJVCh9Sb3V0aW5nU2V0QW1vcnRpemVkVmVoaWNsZUNvc3RzEg4KBmxpbmVhchgBIAEoAxIRCglxdWFkcmF0aWMYAiABKAMSDwoHdmVoaWNsZRgDIAEoBSJCCh5Sb3V0aW5nU2V0VmVoaWNsZVVzZWRXaGVuRW1wdHkSDwoHaXNfdXNlZBgBIAEoCBIPCgd2ZWhpY2xlGAIgASgFIkQKI1JvdXRpbmdBZGRTb2Z0U2FtZVZlaGljbGVDb25zdHJhaW50Eg8KB2luZGljZXMYASADKAMSDAoEY29zdBgCIAEoAyJBCh5Sb3V0aW5nU2V0UGlja3VwRGVsaXZlcnlQb2xpY3kSDgoGcG9saWN5GAEgASgFEg8KB3ZlaGljbGUYAiABKAUiQgoTUm91dGluZ1NldFZpc2l0VHlwZRINCgVpbmRleBgBIAEoAxIMCgR0eXBlGAIgASgFEg4KBnBvbGljeRgDIAEoBSJBCiFSb3V0aW5nQWRkSGFyZFR5cGVJbmNvbXBhdGliaWxpdHkSDQoFdHlwZTEYASABKAUSDQoFdHlwZTIYAiABKAUiRQolUm91dGluZ0FkZFRlbXBvcmFsVHlwZUluY29tcGF0aWJpbGl0eRINCgV0eXBlMRgBIAEoBRINCgV0eXBlMhgCIAEoBSKZAQoZUm91dGluZ0FkZFR5cGVSZXF1aXJlbWVudBJACgRraW5kGAEgASgOMjIub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nVHlwZVJlcXVpcmVtZW50S2luZBIWCg5kZXBlbmRlbnRfdHlwZRgCIAEoBRIiChpyZXF1aXJlZF90eXBlX2FsdGVybmF0aXZlcxgDIAMoBSKEAgoTUm91dGluZ0FkZEZpbmFsaXplchJCCg12YXJpYWJsZV9raW5kGAEgASgOMisub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nVmFyaWFibGVLaW5kEhYKDmRpbWVuc2lvbl9uYW1lGAIgASgJEg0KBWluZGV4GAMgASgDEjoKBGtpbmQYBCABKA4yLC5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdGaW5hbGl6ZXJLaW5kEg4KBnRhcmdldBgFIAEoAxITCgZ3ZWlnaHQYBiABKANIAIgBARIWCg5yZXNvdXJjZV9ncm91cBgHIAEoBUIJCgdfd2VpZ2h0IpQBChhSb3V0aW5nVmFyaWFibGVSZWZlcmVuY2USOQoEa2luZBgBIAEoDjIrLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ1ZhcmlhYmxlS2luZBIWCg5kaW1lbnNpb25fbmFtZRgCIAEoCRINCgVpbmRleBgDIAEoAxIWCg5yZXNvdXJjZV9ncm91cBgEIAEoBSJoChJSb3V0aW5nU2V0VGFidVZhcnMSQwoJdmFyaWFibGVzGAEgAygLMjAub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nVmFyaWFibGVSZWZlcmVuY2USDQoFcmVzZXQYAiABKAgixAEKE1JvdXRpbmdNb2RpZnlEb21haW4SQgoIdmFyaWFibGUYASABKAsyMC5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdWYXJpYWJsZVJlZmVyZW5jZRI7CgZhY3Rpb24YAiABKA4yKy5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdEb21haW5BY3Rpb24SDQoFbG93ZXIYAyABKAMSDQoFdXBwZXIYBCABKAMSDgoGdmFsdWVzGAUgAygDImwKEVJvdXRpbmdMaW5lYXJUZXJtEkIKCHZhcmlhYmxlGAEgASgLMjAub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nVmFyaWFibGVSZWZlcmVuY2USEwoLY29lZmZpY2llbnQYAiABKAMiYwoXUm91dGluZ0xpbmVhckV4cHJlc3Npb24SOAoFdGVybXMYASADKAsyKS5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdMaW5lYXJUZXJtEg4KBm9mZnNldBgCIAEoAyKsAQoXUm91dGluZ0xpbmVhckNvbXBhcmlzb24SPQoEbGVmdBgBIAEoCzIvLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0xpbmVhckV4cHJlc3Npb24SPgoFcmlnaHQYAiABKAsyLy5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdMaW5lYXJFeHByZXNzaW9uEhIKCmNvbXBhcmlzb24YAyABKAUiwgIKGlJvdXRpbmdBZGRMaW5lYXJDb25zdHJhaW50Ej0KBGxlZnQYASABKAsyLy5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdMaW5lYXJFeHByZXNzaW9uEj4KBXJpZ2h0GAIgASgLMi8ub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nTGluZWFyRXhwcmVzc2lvbhISCgpjb21wYXJpc29uGAMgASgFEkMKCmNvbmRpdGlvbnMYBCADKAsyLy5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdMaW5lYXJDb21wYXJpc29uEkwKEmJvb2xlYW5fY29uZGl0aW9ucxgFIAMoCzIwLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0Jvb2xlYW5FeHByZXNzaW9uIkwKE1JvdXRpbmdBcmNDb3N0UXVlcnkSEgoKZnJvbV9pbmRleBgBIAEoAxIQCgh0b19pbmRleBgCIAEoAxIPCgd2ZWhpY2xlGAMgASgFIrwBChJSb3V0aW5nRG9tYWluUXVlcnkSQgoIdmFyaWFibGUYASABKAsyMC5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdWYXJpYWJsZVJlZmVyZW5jZRIbCg5jb250YWluc192YWx1ZRgCIAEoA0gAiAEBEh0KEHNvZnRfbG93ZXJfYm91bmQYAyABKAhIAYgBAUIRCg9fY29udGFpbnNfdmFsdWVCEwoRX3NvZnRfbG93ZXJfYm91bmQimAEKE1JvdXRpbmdEb21haW5SZXN1bHQSCwoDbWluGAEgASgDEgsKA21heBgCIAEoAxIMCgRzaXplGAMgASgEEg0KBWJvdW5kGAQgASgIEhUKCGNvbnRhaW5zGAUgASgISACIAQESFwoKc29mdF9ib3VuZBgGIAEoA0gBiAEBQgsKCV9jb250YWluc0INCgtfc29mdF9ib3VuZCLAJgoVUm91dGluZ01vZGVsT3BlcmF0aW9uEkQKDWFkZF9kaW1lbnNpb24YASABKAsyKy5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdBZGREaW1lbnNpb25IABJtCiNhZGRfZGltZW5zaW9uX3dpdGhfdmVoaWNsZV9jYXBhY2l0eRgCIAEoCzI+Lm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0FkZERpbWVuc2lvbldpdGhWZWhpY2xlQ2FwYWNpdHlIABJtCiNhZGRfZGltZW5zaW9uX3dpdGhfdmVoaWNsZV90cmFuc2l0cxgDIAEoCzI+Lm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0FkZERpbWVuc2lvbldpdGhWZWhpY2xlVHJhbnNpdHNIABJVChZhZGRfY29uc3RhbnRfZGltZW5zaW9uGAQgASgLMjMub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nQWRkQ29uc3RhbnREaW1lbnNpb25IABJRChRhZGRfdmVjdG9yX2RpbWVuc2lvbhgFIAEoCzIxLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0FkZFZlY3RvckRpbWVuc2lvbkgAElEKFGFkZF9tYXRyaXhfZGltZW5zaW9uGAYgASgLMjEub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nQWRkTWF0cml4RGltZW5zaW9uSAASSAoPYWRkX2Rpc2p1bmN0aW9uGAcgASgLMi0ub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nQWRkRGlzanVuY3Rpb25IABJWChdhZGRfcGlja3VwX2FuZF9kZWxpdmVyeRgIIAEoCzIzLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0FkZFBpY2t1cEFuZERlbGl2ZXJ5SAASZgofYWRkX3ZlaGljbGVfZXF1YWxpdHlfY29uc3RyYWludBgJIAEoCzI7Lm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0FkZFZlaGljbGVFcXVhbGl0eUNvbnN0cmFpbnRIABJqCiJhZGRfY3VtdWxfbGVzc19vcl9lcXVhbF9jb25zdHJhaW50GAogASgLMjwub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nQWRkQ3VtdWxMZXNzT3JFcXVhbENvbnN0cmFpbnRIABJZChlzZXRfc29mdF9zcGFuX3VwcGVyX2JvdW5kGAsgASgLMjQub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nU2V0U29mdFNwYW5VcHBlckJvdW5kSAASdQooc2V0X3F1YWRyYXRpY19jb3N0X3NvZnRfc3Bhbl91cHBlcl9ib3VuZBgMIAEoCzJBLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ1NldFF1YWRyYXRpY0Nvc3RTb2Z0U3BhblVwcGVyQm91bmRIABJqCiJzZXRfYXJjX2Nvc3RfZXZhbHVhdG9yX29mX3ZlaGljbGVzGA0gASgLMjwub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nU2V0QXJjQ29zdEV2YWx1YXRvck9mVmVoaWNsZXNIABJPChNhZGRfbm9kZV9wcmVjZWRlbmNlGA4gASgLMjAub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nQWRkTm9kZVByZWNlZGVuY2VIABJJChBzZXRfY3VtdWxfYm91bmRzGA8gASgLMi0ub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nU2V0Q3VtdWxCb3VuZHNIABJjCh5zZXRfYWxsb3dlZF92ZWhpY2xlc19mb3JfaW5kZXgYECABKAsyOS5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdTZXRBbGxvd2VkVmVoaWNsZXNGb3JJbmRleEgAEk0KEnNldF92ZWhpY2xlX3ZhbHVlcxgRIAEoCzIvLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ1NldFZlaGljbGVWYWx1ZXNIABJHCg9zZXRfbmV4dF92YWx1ZXMYEiABKAsyLC5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdTZXROZXh0VmFsdWVzSAASSQoQc2V0X3NsYWNrX2JvdW5kcxgTIAEoCzItLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ1NldFNsYWNrQm91bmRzSAASSwoRc2V0X2FjdGl2ZV92YWx1ZXMYFCABKAsyLi5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdTZXRBY3RpdmVWYWx1ZXNIABJPChNzZXRfZGltZW5zaW9uX3ZhbHVlGBUgASgLMjAub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nU2V0RGltZW5zaW9uVmFsdWVIABJQChRzZXRfY3VtdWxfc29mdF9ib3VuZBgWIAEoCzIwLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ1NldEN1bXVsU29mdEJvdW5kSAASXgobc2V0X21heGltdW1fYWN0aXZlX3ZlaGljbGVzGBcgASgLMjcub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nU2V0TWF4aW11bUFjdGl2ZVZlaGljbGVzSAASVAoWc2V0X2ZpeGVkX3ZlaGljbGVfY29zdBgYIAEoCzIyLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ1NldEZpeGVkVmVoaWNsZUNvc3RIABJeChtzZXRfYW1vcnRpemVkX3ZlaGljbGVfY29zdHMYGSABKAsyNy5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdTZXRBbW9ydGl6ZWRWZWhpY2xlQ29zdHNIABJdChtzZXRfdmVoaWNsZV91c2VkX3doZW5fZW1wdHkYGiABKAsyNi5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdTZXRWZWhpY2xlVXNlZFdoZW5FbXB0eUgAEmcKIGFkZF9zb2Z0X3NhbWVfdmVoaWNsZV9jb25zdHJhaW50GBsgASgLMjsub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nQWRkU29mdFNhbWVWZWhpY2xlQ29uc3RyYWludEgAElwKGnNldF9waWNrdXBfZGVsaXZlcnlfcG9saWN5GBwgASgLMjYub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nU2V0UGlja3VwRGVsaXZlcnlQb2xpY3lIABKDAQovYWRkX2RpbWVuc2lvbl93aXRoX3ZlaGljbGVfdHJhbnNpdF9hbmRfY2FwYWNpdHkYHSABKAsySC5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdBZGREaW1lbnNpb25XaXRoVmVoaWNsZVRyYW5zaXRBbmRDYXBhY2l0eUgAEkUKDnNldF92aXNpdF90eXBlGB4gASgLMisub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nU2V0VmlzaXRUeXBlSAASYgodYWRkX2hhcmRfdHlwZV9pbmNvbXBhdGliaWxpdHkYHyABKAsyOS5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdBZGRIYXJkVHlwZUluY29tcGF0aWJpbGl0eUgAEmoKIWFkZF90ZW1wb3JhbF90eXBlX2luY29tcGF0aWJpbGl0eRggIAEoCzI9Lm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0FkZFRlbXBvcmFsVHlwZUluY29tcGF0aWJpbGl0eUgAElEKFGFkZF90eXBlX3JlcXVpcmVtZW50GCEgASgLMjEub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nQWRkVHlwZVJlcXVpcmVtZW50SAASRAoNYWRkX2ZpbmFsaXplchgiIAEoCzIrLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0FkZEZpbmFsaXplckgAEkQKDW1vZGlmeV9kb21haW4YIyABKAsyKy5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdNb2RpZnlEb21haW5IABJTChVhZGRfbGluZWFyX2NvbnN0cmFpbnQYJCABKAsyMi5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdBZGRMaW5lYXJDb25zdHJhaW50SAASUQoUYWRkX2Jvb2xlYW5fdmFyaWFibGUYJSABKAsyMS5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdBZGRCb29sZWFuVmFyaWFibGVIABJVChZhZGRfYm9vbGVhbl9jb25zdHJhaW50GCYgASgLMjMub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nQWRkQm9vbGVhbkNvbnN0cmFpbnRIABJVChZhZGRfaW50ZWdlcl9leHByZXNzaW9uGCcgASgLMjMub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nQWRkSW50ZWdlckV4cHJlc3Npb25IABJNChJhZGRfYnJlYWtfaW50ZXJ2YWwYKCABKAsyLy5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdBZGRCcmVha0ludGVydmFsSAASTwoTc2V0X2JyZWFrX2ludGVydmFscxgpIAEoCzIwLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ1NldEJyZWFrSW50ZXJ2YWxzSAASXgobc2V0X2JyZWFrX2Rpc3RhbmNlX2R1cmF0aW9uGCogASgLMjcub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nU2V0QnJlYWtEaXN0YW5jZUR1cmF0aW9uSAASUgoVc2V0X3BhdGhfZW5lcmd5X2Nvc3RzGCsgASgLMjEub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nU2V0UGF0aEVuZXJneUNvc3RzSAASVgoXYWRkX3NhbWVfYWN0aXZpdHlfZ3JvdXAYLCABKAsyMy5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdBZGRTYW1lQWN0aXZpdHlHcm91cEgAElcKF2FkZF9kZXBlbmRlbnRfZGltZW5zaW9uGC0gASgLMjQub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nQWRkRGVwZW5kZW50RGltZW5zaW9uSAASXwocYWRkX3BpY2t1cF9hbmRfZGVsaXZlcnlfc2V0cxguIAEoCzI3Lm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0FkZFBpY2t1cEFuZERlbGl2ZXJ5U2V0c0gAEmEKHXNldF9waWNrdXBfdG9fZGVsaXZlcnlfbGltaXRzGC8gASgLMjgub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nU2V0UGlja3VwVG9EZWxpdmVyeUxpbWl0c0gAEk0KHHNldF9maXJzdF9zb2x1dGlvbl9ldmFsdWF0b3IYMCABKAsyJS5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdNYXRyaXhIABIrCiFzZXRfcHJpbWFyeV9jb25zdHJhaW5lZF9kaW1lbnNpb24YMSABKAlIABJRChRhZGRfcm91dGVfY29uc3RyYWludBgyIAEoCzIxLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0FkZFJvdXRlQ29uc3RyYWludEgAEk0KEnNldF9waWVjZXdpc2VfY29zdBgzIAEoCzIvLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ1NldFBpZWNld2lzZUNvc3RIABJXChdhZGRfZm9yYmlkZGVuX2ludGVydmFscxg0IAEoCzI0Lm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0FkZEZvcmJpZGRlbkludGVydmFsc0gAEk0KEnNldF9zd2VlcF9hcnJhbmdlchg1IAEoCzIvLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ1NldFN3ZWVwQXJyYW5nZXJIABJZChphZGRfb3JkZXJlZF9hY3Rpdml0eV9ncm91cBg2IAEoCzIzLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ09yZGVyZWRBY3Rpdml0eUdyb3VwSAASQwoNc2V0X3RhYnVfdmFycxg3IAEoCzIqLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ1NldFRhYnVWYXJzSAASNAoqaWdub3JlX2Rpc2p1bmN0aW9uc19hbHJlYWR5X2ZvcmNlZF90b196ZXJvGDggASgISABCCwoJb3BlcmF0aW9uImUKG1JvdXRpbmdQaWVjZXdpc2VDb3N0U2VnbWVudBIPCgdwb2ludF94GAEgASgDEg8KB3BvaW50X3kYAiABKAMSDQoFc2xvcGUYAyABKAMSFQoNb3RoZXJfcG9pbnRfeBgEIAEoAyKHAQoXUm91dGluZ1NldFBpZWNld2lzZUNvc3QSFgoOZGltZW5zaW9uX25hbWUYASABKAkSDQoFaW5kZXgYAiABKAMSRQoIc2VnbWVudHMYAyADKAsyMy5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdQaWVjZXdpc2VDb3N0U2VnbWVudCLXAQoRUm91dGluZ01vZGVsUXVlcnkSOwoEa2luZBgBIAEoDjItLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ01vZGVsUXVlcnlLaW5kEg0KBWluZGV4GAIgASgDEhMKC290aGVyX2luZGV4GAMgASgDEhgKEHZlaGljbGVfb3JfY2xhc3MYBCABKAUSFQoNZGVmYXVsdF92YWx1ZRgFIAEoAxIbChNwcmVkaWNhdGVfZXZhbHVhdG9yGAYgASgFEhMKC3RoaXJkX2luZGV4GAcgASgDIiQKEVJvdXRpbmdJbmRleEdyb3VwEg8KB2luZGljZXMYASADKAUiTwoSUm91dGluZ0luZGV4R3JvdXBzEjkKBmdyb3VwcxgBIAMoCzIpLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0luZGV4R3JvdXAi5AEKFlJvdXRpbmdNb2RlbEluc3BlY3Rpb24SEgoFdmFsdWUYASABKANIAIgBARIZChFkaW1lbnNpb25faW5kaWNlcxgCIAMoBRIPCgdpbmRpY2VzGAMgAygFEjkKBmdyb3VwcxgEIAMoCzIpLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0luZGV4R3JvdXASRQoRcHJlY2VkZW5jZV9ncm91cHMYBSADKAsyKi5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdJbmRleEdyb3Vwc0IICgZfdmFsdWUipgIKFVJvdXRpbmdEaW1lbnNpb25RdWVyeRIWCg5kaW1lbnNpb25fbmFtZRgBIAEoCRI/CgRraW5kGAIgASgOMjEub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nRGltZW5zaW9uUXVlcnlLaW5kEg0KBWluZGV4GAMgASgDEhMKC290aGVyX2luZGV4GAQgASgDEhgKEHZlaGljbGVfb3JfY2xhc3MYBSABKAUSDQoFbG93ZXIYBiABKAMSDQoFdXBwZXIYByABKAMSEgoKcGFpcl9pbmRleBgIIAEoBRIgChhwaWNrdXBfYWx0ZXJuYXRpdmVfaW5kZXgYCSABKAUSIgoaZGVsaXZlcnlfYWx0ZXJuYXRpdmVfaW5kZXgYCiABKAUihgEKHFJvdXRpbmdBZGRGb3JiaWRkZW5JbnRlcnZhbHMSFgoOZGltZW5zaW9uX25hbWUYASABKAkSDQoFaW5kZXgYAiABKAMSPwoJaW50ZXJ2YWxzGAMgAygLMiwub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nSW50NjRJbnRlcnZhbCIyChRSb3V0aW5nSW50NjRJbnRlcnZhbBINCgVzdGFydBgBIAEoAxILCgNlbmQYAiABKAMiswIKGlJvdXRpbmdEaW1lbnNpb25JbnNwZWN0aW9uEhIKBXZhbHVlGAEgASgDSACIAQESPwoJaW50ZXJ2YWxzGAIgAygLMiwub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nSW50NjRJbnRlcnZhbBIhChloYXNfcGllY2V3aXNlX2xpbmVhcl9jb3N0GAMgASgIEkoKDWNvc3Rfc2VnbWVudHMYBCADKAsyMy5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdQaWVjZXdpc2VDb3N0U2VnbWVudBJHChBub2RlX3ByZWNlZGVuY2VzGAUgAygLMi0ub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nTm9kZVByZWNlZGVuY2VCCAoGX3ZhbHVlImQKFVJvdXRpbmdOb2RlUHJlY2VkZW5jZRINCgVmaXJzdBgBIAEoAxIOCgZzZWNvbmQYAiABKAMSDgoGb2Zmc2V0GAMgASgDEhwKFHBlcmZvcm1lZF9jb25zdHJhaW50GAQgASgFIl0KGVJvdXRpbmdBZGRSb3V0ZUNvbnN0cmFpbnQSEQoJZXZhbHVhdG9yGAEgASgFEi0KJWNvc3RzX2FyZV9ob21vZ2VuZW91c19hY3Jvc3NfdmVoaWNsZXMYAiABKAgiTgodUm91dGluZ1BpY2t1cERlbGl2ZXJ5UG9zaXRpb24SEgoKcGFpcl9pbmRleBgBIAEoBRIZChFhbHRlcm5hdGl2ZV9pbmRleBgCIAEoBSLZAQofUm91dGluZ1BpY2t1cERlbGl2ZXJ5SW5zcGVjdGlvbhJFCgZwaWNrdXAYASABKAsyNS5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdQaWNrdXBEZWxpdmVyeVBvc2l0aW9uEkcKCGRlbGl2ZXJ5GAIgASgLMjUub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nUGlja3VwRGVsaXZlcnlQb3NpdGlvbhIRCglpc19waWNrdXAYAyABKAgSEwoLaXNfZGVsaXZlcnkYBCABKAgiSAodUm91dGluZ0JyZWFrSW5zcGVjdGlvblJlcXVlc3QSFgoOZGltZW5zaW9uX25hbWUYASABKAkSDwoHdmVoaWNsZRgCIAEoBSJCChxSb3V0aW5nQnJlYWtEaXN0YW5jZUR1cmF0aW9uEhAKCGRpc3RhbmNlGAEgASgDEhAKCGR1cmF0aW9uGAIgASgDIpgCChlSb3V0aW5nQnJlYWtDb25maWd1cmF0aW9uEh0KFWhhc19icmVha19jb25zdHJhaW50cxgBIAEoCBIRCglpbnRlcnZhbHMYAiADKAUSTwoRZGlzdGFuY2VfZHVyYXRpb24YAyADKAsyNC5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdCcmVha0Rpc3RhbmNlRHVyYXRpb24SIQoUcHJlX3RyYXZlbF9ldmFsdWF0b3IYBCABKAVIAIgBARIiChVwb3N0X3RyYXZlbF9ldmFsdWF0b3IYBSABKAVIAYgBAUIXChVfcHJlX3RyYXZlbF9ldmFsdWF0b3JCGAoWX3Bvc3RfdHJhdmVsX2V2YWx1YXRvciIfCgxSb3V0aW5nUm91dGUSDwoHaW5kaWNlcxgBIAMoAyK2AQoYUm91dGluZ0luaXRpYWxBc3NpZ25tZW50EjQKBnJvdXRlcxgBIAMoCzIkLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ1JvdXRlEh8KF2lnbm9yZV9pbmFjdGl2ZV9pbmRpY2VzGAIgASgIEkMKCHNuYXBzaG90GAMgASgLMjEub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nQXNzaWdubWVudFNuYXBzaG90IrICChlSb3V0aW5nQXNzaWdubWVudFNuYXBzaG90EkQKCXZhcmlhYmxlcxgBIAMoCzIxLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0Fzc2lnbm1lbnRWYXJpYWJsZRJBCglpbnRlcnZhbHMYAiADKAsyLi5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdCcmVha0Fzc2lnbm1lbnQSHAoPb2JqZWN0aXZlX3ZhbHVlGAMgASgDSACIAQESGgoNb2JqZWN0aXZlX21pbhgEIAEoA0gBiAEBEhoKDW9iamVjdGl2ZV9tYXgYBSABKANIAogBAUISChBfb2JqZWN0aXZlX3ZhbHVlQhAKDl9vYmplY3RpdmVfbWluQhAKDl9vYmplY3RpdmVfbWF4IkgKGVJvdXRpbmdBc3NpZ25tZW50VHJhbnNmZXISEwoLbmV4dF92YWx1ZXMYASADKAUSFgoOdmVoaWNsZV92YWx1ZXMYAiADKAUiXwoRUm91dGluZ1JvdXRlTG9ja3MSNAoGcm91dGVzGAEgAygLMiQub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nUm91dGUSFAoMY2xvc2Vfcm91dGVzGAIgASgIIpwBChRSb3V0aW5nUHJlQXNzaWdubWVudBJRCgtuZXh0X3ZhbHVlcxgBIAMoCzI8Lm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ1ByZUFzc2lnbm1lbnQuTmV4dFZhbHVlc0VudHJ5GjEKD05leHRWYWx1ZXNFbnRyeRILCgNrZXkYASABKAUSDQoFdmFsdWUYAiABKAU6AjgBIk0KFlJvdXRpbmdDdW11bE9wdGltaXplcnMSGQoRZ2xvYmFsX2RpbWVuc2lvbnMYASADKAkSGAoQbG9jYWxfZGltZW5zaW9ucxgCIAMoCSKEAwoXUm91dGluZ1NlYXJjaFN0YXRpc3RpY3MSKQohbnVtX2NwX3NhdF9jYWxsc19pbl9scF9zY2hlZHVsaW5nGAEgASgDEicKH251bV9nbG9wX2NhbGxzX2luX2xwX3NjaGVkdWxpbmcYAiABKAMSHwoXbnVtX21pbl9jb3N0X2Zsb3dfY2FsbHMYAyABKAMSIwobbnVtX2NwX3NhdF9jYWxsc19pbl9yb3V0aW5nGAQgASgDEi8KJ251bV9nZW5lcmFsaXplZF9jcF9zYXRfY2FsbHNfaW5fcm91dGluZxgFIAEoAxIsCh9udW1fZGVjaXNpb25zX2luX2ZpcnN0X3NvbHV0aW9uGAYgASgDSACIAQESKgodbnVtX3JlamVjdHNfaW5fZmlyc3Rfc29sdXRpb24YByABKANIAYgBAUIiCiBfbnVtX2RlY2lzaW9uc19pbl9maXJzdF9zb2x1dGlvbkIgCh5fbnVtX3JlamVjdHNfaW5fZmlyc3Rfc29sdXRpb24ipgMKD1JvdXRpbmdTb2x1dGlvbhIXCg9vYmplY3RpdmVfdmFsdWUYASABKAMSEwoLbmV4dF92YWx1ZXMYAiADKAMSDgoGc3RhcnRzGAMgAygDEgwKBGVuZHMYBCADKAMSQgoKZGltZW5zaW9ucxgFIAMoCzIuLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0RpbWVuc2lvblZhbHVlcxIWCg52ZWhpY2xlX3ZhbHVlcxgGIAMoBRJPChRhc3NpZ25tZW50X3ZhcmlhYmxlcxgHIAMoCzIxLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0Fzc2lnbm1lbnRWYXJpYWJsZRJPChRyZXNvdXJjZV9hc3NpZ25tZW50cxgIIAMoCzIxLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ1Jlc291cmNlQXNzaWdubWVudBJJChFicmVha19hc3NpZ25tZW50cxgJIAMoCzIuLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0JyZWFrQXNzaWdubWVudCLDDwoUUm91dGluZ0JyaWRnZVJlcXVlc3QSIgoadmFsaWRhdGVfc2VhcmNoX3BhcmFtZXRlcnMYKSABKAgSFQoNbnVtX2xvY2F0aW9ucxgBIAEoBRIUCgxudW1fdmVoaWNsZXMYAiABKAUSDgoGc3RhcnRzGAMgAygFEgwKBGVuZHMYBCADKAUSPQoOdHJhbnNpdF9tYXRyaXgYByABKAsyJS5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdNYXRyaXgSQQoKb3BlcmF0aW9ucxgIIAMoCzItLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ01vZGVsT3BlcmF0aW9uEhcKD2RpbWVuc2lvbl9uYW1lcxgJIAMoCRJMChJpbml0aWFsX2Fzc2lnbm1lbnQYCiABKAsyMC5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdJbml0aWFsQXNzaWdubWVudBIVCg1pbnRlcnJ1cHRpYmxlGAsgASgIEh8KF3NlYXJjaF9wYXJhbWV0ZXJzX3Byb3RvGAwgASgMEh8KF3NlYXJjaF9wYXJhbWV0ZXJfZmllbGRzGA0gAygJEh4KFm1vZGVsX3BhcmFtZXRlcnNfcHJvdG8YDiABKAwSHgoWbW9kZWxfcGFyYW1ldGVyX2ZpZWxkcxgPIAMoCRIXCg9zb2x1dGlvbl9ldmVudHMYECABKAgSIQoZdHJhY2tfdW5jaGVja2VkX25laWdoYm9ycxgRIAEoCBIcChRyZWFkX2Fzc2lnbm1lbnRfb25seRgSIAEoCBJCCg5kb21haW5fcXVlcmllcxgTIAMoCzIqLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0RvbWFpblF1ZXJ5EkUKEGFyY19jb3N0X3F1ZXJpZXMYFCADKAsyKy5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdBcmNDb3N0UXVlcnkSRQoPcmVzb3VyY2VfZ3JvdXBzGBUgAygLMiwub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nUmVzb3VyY2VHcm91cBImChlyZXNvdXJjZV9pbnNwZWN0aW9uX2dyb3VwGBYgASgFSACIAQESHwoXaW5zcGVjdF9hY3Rpdml0eV9ncm91cHMYFyABKAgSPgoLcm91dGVfbG9ja3MYGCABKAsyKS5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdSb3V0ZUxvY2tzEh4KFmluc3BlY3RfcHJlX2Fzc2lnbm1lbnQYGSABKAgSTgoTZmlyc3Rfc29sdXRpb25faGludBgaIAEoCzIxLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0Fzc2lnbm1lbnRTbmFwc2hvdBJKChFhc3NpZ25tZW50X2FjdGlvbhgbIAEoDjIvLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0Fzc2lnbm1lbnRBY3Rpb24SUAoVY2FuZGlkYXRlX2Fzc2lnbm1lbnRzGBwgAygLMjEub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nQXNzaWdubWVudFNuYXBzaG90EiAKGHBhY2tpbmdfZHVyYXRpb25fc2Vjb25kcxgdIAEoARIcChRjaGVja19zb2x1dGlvbl9pbl9jcBgeIAEoCBIgChhpbnNwZWN0X2N1bXVsX29wdGltaXplcnMYHyABKAgSIQoZY2FsbF9hdF9zb2x1dGlvbl9tb25pdG9ycxggIAEoCBItCiBwaWNrdXBfZGVsaXZlcnlfaW5zcGVjdGlvbl9pbmRleBghIAEoBUgBiAEBEk8KEGJyZWFrX2luc3BlY3Rpb24YIiABKAsyNS5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdCcmVha0luc3BlY3Rpb25SZXF1ZXN0EkYKD2RpbWVuc2lvbl9xdWVyeRgjIAEoCzItLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0RpbWVuc2lvblF1ZXJ5EhsKE3NlYXJjaF9lbnRyeV9ldmVudHMYJCABKAgSPgoLbW9kZWxfcXVlcnkYJSABKAsyKS5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdNb2RlbFF1ZXJ5Ej4KEHJvdXRlX2Nvc3RfcXVlcnkYJiABKAsyJC5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdSb3V0ZRJFCg9zZWNvbmRhcnlfbW9kZWwYJyABKAsyLC5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdCcmlkZ2VSZXF1ZXN0Ek4KE2Fzc2lnbm1lbnRfdHJhbnNmZXIYKCABKAsyMS5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdBc3NpZ25tZW50VHJhbnNmZXJCHAoaX3Jlc291cmNlX2luc3BlY3Rpb25fZ3JvdXBCIwohX3BpY2t1cF9kZWxpdmVyeV9pbnNwZWN0aW9uX2luZGV4SgQIBRAGSgQIBhAHUhdmaXJzdF9zb2x1dGlvbl9zdHJhdGVneVIOc29sdXRpb25fbGltaXQiiAEKGVJvdXRpbmdTZXRQYXRoRW5lcmd5Q29zdHMSDQoFZm9yY2UYASABKAkSEAoIZGlzdGFuY2UYAiABKAkSEQoJdGhyZXNob2xkGAMgASgDEhIKCmNvc3RfYmVsb3cYBCABKAMSEgoKY29zdF9hYm92ZRgFIAEoAxIPCgd2ZWhpY2xlGAYgASgFIi4KG1JvdXRpbmdBZGRTYW1lQWN0aXZpdHlHcm91cBIPCgdpbmRpY2VzGAEgAygFIicKFFJvdXRpbmdBY3Rpdml0eUdyb3VwEg8KB2luZGljZXMYASADKAUiZgoVUm91dGluZ0FjdGl2aXR5R3JvdXBzEg4KBmdyb3VwcxgBIAMoBRI9CgdtZW1iZXJzGAIgAygLMiwub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nQWN0aXZpdHlHcm91cCJkChZSb3V0aW5nRGltZW5zaW9uVmFsdWVzEgwKBG5hbWUYASABKAkSFAoMY3VtdWxfdmFsdWVzGAIgAygDEhIKCmN1bXVsX21pbnMYAyADKAMSEgoKY3VtdWxfbWF4cxgEIAMoAyJ5ChlSb3V0aW5nQXNzaWdubWVudFZhcmlhYmxlEkIKCHZhcmlhYmxlGAEgASgLMjAub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nVmFyaWFibGVSZWZlcmVuY2USCwoDbWluGAIgASgDEgsKA21heBgDIAEoAyIuChBSb3V0aW5nUm91dGVDb3N0EhEKBGNvc3QYASABKANIAIgBAUIHCgVfY29zdCLdDwoVUm91dGluZ0JyaWRnZVJlc3BvbnNlEiMKFnNlYXJjaF9wYXJhbWV0ZXJfZXJyb3IYIyABKAlIAIgBARIUCgxoYXNfc29sdXRpb24YASABKAgSDgoGc3RhdHVzGAIgASgFEhcKD29iamVjdGl2ZV92YWx1ZRgDIAEoAxITCgtuZXh0X3ZhbHVlcxgEIAMoAxIOCgZzdGFydHMYBSADKAMSDAoEZW5kcxgGIAMoAxJCCgpkaW1lbnNpb25zGAcgAygLMi4ub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nRGltZW5zaW9uVmFsdWVzEhwKFGxvY2FsX3NlYXJjaF9wcm9maWxlGAggASgJEj4KC3NvbHZlX2V2ZW50GAkgASgLMikub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nU29sdmVFdmVudBIWCg52ZWhpY2xlX3ZhbHVlcxgKIAMoBRIuCiFhdXRvbWF0aWNfZmlyc3Rfc29sdXRpb25fc3RyYXRlZ3kYCyABKAVIAYgBARJDCg5kb21haW5fcmVzdWx0cxgMIAMoCzIrLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0RvbWFpblJlc3VsdBIRCglhcmNfY29zdHMYDSADKAMSTwoUYXNzaWdubWVudF92YXJpYWJsZXMYDiADKAsyMS5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdBc3NpZ25tZW50VmFyaWFibGUSTwoUcmVzb3VyY2VfYXNzaWdubWVudHMYDyADKAsyMS5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdSZXNvdXJjZUFzc2lnbm1lbnQSTgoTcmVzb3VyY2VfaW5zcGVjdGlvbhgQIAEoCzIxLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ1Jlc291cmNlSW5zcGVjdGlvbhJJChFicmVha19hc3NpZ25tZW50cxgRIAMoCzIuLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0JyZWFrQXNzaWdubWVudBJGCg9hY3Rpdml0eV9ncm91cHMYEiABKAsyLS5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdBY3Rpdml0eUdyb3VwcxIaCg1sb2Nrc19hcHBsaWVkGBMgASgISAKIAQESRAoOcHJlX2Fzc2lnbm1lbnQYFCABKAsyLC5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdQcmVBc3NpZ25tZW50EkQKE2NvbGxlY3RlZF9zb2x1dGlvbnMYFSADKAsyJy5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdTb2x1dGlvbhIfChJ0aW1lX2xpbWl0X3JlYWNoZWQYFiABKAhIA4gBARIhChRjb21wdXRlZF9sb3dlcl9ib3VuZBgXIAEoA0gEiAEBEiIKFW9iamVjdGl2ZV9sb3dlcl9ib3VuZBgYIAEoA0gFiAEBEkoKEXNlYXJjaF9zdGF0aXN0aWNzGBkgASgLMi8ub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nU2VhcmNoU3RhdGlzdGljcxJIChBjdW11bF9vcHRpbWl6ZXJzGBogASgLMi4ub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nQ3VtdWxPcHRpbWl6ZXJzEiAKE2Fzc2lnbm1lbnRfZmVhc2libGUYGyABKAhIBogBARJbChpwaWNrdXBfZGVsaXZlcnlfaW5zcGVjdGlvbhgcIAEoCzI3Lm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ1BpY2t1cERlbGl2ZXJ5SW5zcGVjdGlvbhJOChNicmVha19jb25maWd1cmF0aW9uGB0gASgLMjEub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nQnJlYWtDb25maWd1cmF0aW9uElAKFGRpbWVuc2lvbl9pbnNwZWN0aW9uGB4gASgLMjIub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nRGltZW5zaW9uSW5zcGVjdGlvbhIWCg5zZWFyY2hfZW50ZXJlZBgfIAEoCBJIChBtb2RlbF9pbnNwZWN0aW9uGCAgASgLMi4ub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nTW9kZWxJbnNwZWN0aW9uEjwKCnJvdXRlX2Nvc3QYISABKAsyKC5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdSb3V0ZUNvc3QSSgoPYXNzaWdubWVudF9zZWVkGCIgASgLMjEub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nQXNzaWdubWVudFNuYXBzaG90QhkKF19zZWFyY2hfcGFyYW1ldGVyX2Vycm9yQiQKIl9hdXRvbWF0aWNfZmlyc3Rfc29sdXRpb25fc3RyYXRlZ3lCEAoOX2xvY2tzX2FwcGxpZWRCFQoTX3RpbWVfbGltaXRfcmVhY2hlZEIXChVfY29tcHV0ZWRfbG93ZXJfYm91bmRCGAoWX29iamVjdGl2ZV9sb3dlcl9ib3VuZEIWChRfYXNzaWdubWVudF9mZWFzaWJsZSKAAQoXUm91dGluZ0FkZEJyZWFrSW50ZXJ2YWwSDQoFaW5kZXgYASABKAUSEQoJc3RhcnRfbWluGAIgASgDEhEKCXN0YXJ0X21heBgDIAEoAxIQCghkdXJhdGlvbhgEIAEoAxIQCghvcHRpb25hbBgFIAEoCBIMCgRuYW1lGAYgASgJIrsCChhSb3V0aW5nU2V0QnJlYWtJbnRlcnZhbHMSFgoOZGltZW5zaW9uX25hbWUYASABKAkSEQoJaW50ZXJ2YWxzGAIgAygFEg8KB3ZlaGljbGUYAyABKAUSOQoKcHJlX3RyYXZlbBgEIAEoCzIlLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ01hdHJpeBI6Cgtwb3N0X3RyYXZlbBgFIAEoCzIlLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ01hdHJpeBIeChFwcmVfdHJhdmVsX2hhbmRsZRgGIAEoBUgAiAEBEh8KEnBvc3RfdHJhdmVsX2hhbmRsZRgHIAEoBUgBiAEBQhQKEl9wcmVfdHJhdmVsX2hhbmRsZUIVChNfcG9zdF90cmF2ZWxfaGFuZGxlIm4KH1JvdXRpbmdTZXRCcmVha0Rpc3RhbmNlRHVyYXRpb24SFgoOZGltZW5zaW9uX25hbWUYASABKAkSDwoHdmVoaWNsZRgCIAEoBRIQCghkaXN0YW5jZRgDIAEoAxIQCghkdXJhdGlvbhgEIAEoAyLlAQoWUm91dGluZ0JyZWFrQXNzaWdubWVudBINCgVpbmRleBgBIAEoBRIVCg1wZXJmb3JtZWRfbWluGAIgASgDEhUKDXBlcmZvcm1lZF9tYXgYAyABKAMSFgoJc3RhcnRfbWluGAQgASgDSACIAQESFgoJc3RhcnRfbWF4GAUgASgDSAGIAQESFAoHZW5kX21pbhgGIAEoA0gCiAEBEhQKB2VuZF9tYXgYByABKANIA4gBAUIMCgpfc3RhcnRfbWluQgwKCl9zdGFydF9tYXhCCgoIX2VuZF9taW5CCgoIX2VuZF9tYXgiVwoRUm91dGluZ1NvbHZlRXZlbnQSFwoPb2JqZWN0aXZlX3ZhbHVlGAEgASgDEhYKDnNvbHV0aW9uX2NvdW50GAIgASgDEhEKCXVuY2hlY2tlZBgDIAEoCCJTCg9Sb3V0aW5nUmVzb3VyY2USFgoOZGltZW5zaW9uX25hbWUYASABKAkSFAoMc3RhcnRfZG9tYWluGAIgAygDEhIKCmVuZF9kb21haW4YAyADKAMiPQoXUm91dGluZ1ZlaGljbGVSZXNvdXJjZXMSDwoHdmVoaWNsZRgBIAEoBRIRCglyZXNvdXJjZXMYAiADKAUiuQEKFFJvdXRpbmdSZXNvdXJjZUdyb3VwEjoKCXJlc291cmNlcxgBIAMoCzInLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ1Jlc291cmNlEhkKEXJlcXVpcmVkX3ZlaGljbGVzGAIgAygFEkoKEWFsbG93ZWRfcmVzb3VyY2VzGAMgAygLMi8ub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nVmVoaWNsZVJlc291cmNlcyI3ChlSb3V0aW5nUmVzb3VyY2VBc3NpZ25tZW50EgwKBG1pbnMYASADKAMSDAoEbWF4cxgCIAMoAyJ2ChhSb3V0aW5nSW5zcGVjdGVkUmVzb3VyY2USEwoLY2xhc3NfaW5kZXgYASABKAUSRQoUZGltZW5zaW9uX2F0dHJpYnV0ZXMYAiADKAsyJy5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdSZXNvdXJjZSJ3ChRSb3V0aW5nUmVzb3VyY2VDbGFzcxIYChByZXNvdXJjZV9pbmRpY2VzGAEgAygFEkUKFGRpbWVuc2lvbl9hdHRyaWJ1dGVzGAIgAygLMicub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nUmVzb3VyY2UivAEKGVJvdXRpbmdSZXNvdXJjZUluc3BlY3Rpb24SGwoTYWZmZWN0ZWRfZGltZW5zaW9ucxgBIAMoCRJDCglyZXNvdXJjZXMYAiADKAsyMC5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdJbnNwZWN0ZWRSZXNvdXJjZRI9CgdjbGFzc2VzGAMgAygLMiwub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nUmVzb3VyY2VDbGFzcyKEAgoYUm91dGluZ0Jvb2xlYW5FeHByZXNzaW9uEgwKBGtpbmQYASABKAUSDQoFdmFsdWUYAiABKAgSQgoIdmFyaWFibGUYAyABKAsyMC5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdWYXJpYWJsZVJlZmVyZW5jZRJDCgpjb21wYXJpc29uGAQgASgLMi8ub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nTGluZWFyQ29tcGFyaXNvbhJCCghvcGVyYW5kcxgFIAMoCzIwLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0Jvb2xlYW5FeHByZXNzaW9uInAKGVJvdXRpbmdBZGRCb29sZWFuVmFyaWFibGUSDQoFaW5kZXgYASABKAUSRAoKZXhwcmVzc2lvbhgCIAEoCzIwLm9ydG9vbHNfd2FzbS5icmlkZ2UudjEuUm91dGluZ0Jvb2xlYW5FeHByZXNzaW9uImMKG1JvdXRpbmdBZGRCb29sZWFuQ29uc3RyYWludBJECgpleHByZXNzaW9uGAEgASgLMjAub3J0b29sc193YXNtLmJyaWRnZS52MS5Sb3V0aW5nQm9vbGVhbkV4cHJlc3Npb24ifQobUm91dGluZ0FkZEludGVnZXJFeHByZXNzaW9uEg0KBWluZGV4GAEgASgFEgwKBGtpbmQYAiABKAUSQQoIb3BlcmFuZHMYAyADKAsyLy5vcnRvb2xzX3dhc20uYnJpZGdlLnYxLlJvdXRpbmdMaW5lYXJFeHByZXNzaW9uKogCChlSb3V0aW5nRGltZW5zaW9uVmFsdWVLaW5kEiwKKFJPVVRJTkdfRElNRU5TSU9OX1ZBTFVFX0tJTkRfVU5TUEVDSUZJRUQQABIxCi1ST1VUSU5HX0RJTUVOU0lPTl9WQUxVRV9LSU5EX1NQQU5fVVBQRVJfQk9VTkQQARIqCiZST1VUSU5HX0RJTUVOU0lPTl9WQUxVRV9LSU5EX1NQQU5fQ09TVBACEisKJ1JPVVRJTkdfRElNRU5TSU9OX1ZBTFVFX0tJTkRfU0xBQ0tfQ09TVBADEjEKLVJPVVRJTkdfRElNRU5TSU9OX1ZBTFVFX0tJTkRfR0xPQkFMX1NQQU5fQ09TVBAEKlIKGlJvdXRpbmdUeXBlUmVxdWlyZW1lbnRLaW5kEhAKDFNBTUVfVkVISUNMRRAAEg8KC1dIRU5fQURESU5HEAESEQoNV0hFTl9SRU1PVklORxACKpcBChRSb3V0aW5nRmluYWxpemVyS2luZBIhCh1ST1VUSU5HX0ZJTkFMSVpFUl9VTlNQRUNJRklFRBAAEh4KGlJPVVRJTkdfRklOQUxJWkVSX01JTklNSVpFEAESHgoaUk9VVElOR19GSU5BTElaRVJfTUFYSU1JWkUQAhIcChhST1VUSU5HX0ZJTkFMSVpFUl9UQVJHRVQQAyqxAwoTUm91dGluZ1ZhcmlhYmxlS2luZBIgChxST1VUSU5HX1ZBUklBQkxFX1VOU1BFQ0lGSUVEEAASGgoWUk9VVElOR19WQVJJQUJMRV9DVU1VTBABEhoKFlJPVVRJTkdfVkFSSUFCTEVfU0xBQ0sQAhIZChVST1VUSU5HX1ZBUklBQkxFX05FWFQQAxIcChhST1VUSU5HX1ZBUklBQkxFX1ZFSElDTEUQBBIbChdST1VUSU5HX1ZBUklBQkxFX0FDVElWRRAFEhwKGFJPVVRJTkdfVkFSSUFCTEVfVFJBTlNJVBAGEiIKHlJPVVRJTkdfVkFSSUFCTEVfRklYRURfVFJBTlNJVBAHEiMKH1JPVVRJTkdfVkFSSUFCTEVfQUNUSVZFX1ZFSElDTEUQCBIlCiFST1VUSU5HX1ZBUklBQkxFX1JPVVRFX0NPTlNJREVSRUQQCRIdChlST1VUSU5HX1ZBUklBQkxFX1JFU09VUkNFEAoSHAoYUk9VVElOR19WQVJJQUJMRV9CT09MRUFOEAsSHwobUk9VVElOR19WQVJJQUJMRV9FWFBSRVNTSU9OEAwqsAEKE1JvdXRpbmdEb21haW5BY3Rpb24SHgoaUk9VVElOR19ET01BSU5fVU5TUEVDSUZJRUQQABIYChRST1VUSU5HX0RPTUFJTl9SQU5HRRABEhkKFVJPVVRJTkdfRE9NQUlOX1ZBTFVFUxACEiIKHlJPVVRJTkdfRE9NQUlOX1JFTU9WRV9JTlRFUlZBTBADEiAKHFJPVVRJTkdfRE9NQUlOX1JFTU9WRV9WQUxVRVMQBCqOBQoZUm91dGluZ0RpbWVuc2lvblF1ZXJ5S2luZBIjCh9ST1VUSU5HX0RJTUVOU0lPTl9RVUVSWV9UUkFOU0lUEAASKQolUk9VVElOR19ESU1FTlNJT05fUVVFUllfVFJBTlNJVF9DTEFTUxABEi0KKVJPVVRJTkdfRElNRU5TSU9OX1FVRVJZX0FMTE9XRURfSU5URVJWQUxTEAISLworUk9VVElOR19ESU1FTlNJT05fUVVFUllfRk9SQklEREVOX0lOVEVSVkFMUxADEikKJVJPVVRJTkdfRElNRU5TSU9OX1FVRVJZX0ZJUlNUX0FMTE9XRUQQBBIoCiRST1VUSU5HX0RJTUVOU0lPTl9RVUVSWV9MQVNUX0FMTE9XRUQQBRIqCiZST1VUSU5HX0RJTUVOU0lPTl9RVUVSWV9QSUVDRVdJU0VfQ09TVBAGEikKJVJPVVRJTkdfRElNRU5TSU9OX1FVRVJZX1ZFSElDTEVfQ0xBU1MQBxIkCiBST1VUSU5HX0RJTUVOU0lPTl9RVUVSWV9JU19VTkFSWRAIEjEKLVJPVVRJTkdfRElNRU5TSU9OX1FVRVJZX1BJQ0tVUF9ERUxJVkVSWV9MSU1JVBAJEiwKKFJPVVRJTkdfRElNRU5TSU9OX1FVRVJZX05PREVfUFJFQ0VERU5DRVMQChItCilST1VUSU5HX0RJTUVOU0lPTl9RVUVSWV9UUkFOU0lUU19QT1NJVElWRRALEigKJFJPVVRJTkdfRElNRU5TSU9OX1FVRVJZX1RSQU5TSVRfU0lHThAMEjUKMVJPVVRJTkdfRElNRU5TSU9OX1FVRVJZX1NIT1JURVNUX1RSQU5TSVRJT05fU0xBQ0sQDSraCwoVUm91dGluZ01vZGVsUXVlcnlLaW5kEioKJlJPVVRJTkdfTU9ERUxfUVVFUllfVkVISUNMRV9DT1NUX0NMQVNTEAASLgoqUk9VVElOR19NT0RFTF9RVUVSWV9IQVNfVkVISUNMRV9DT1NUX0NMQVNTEAESKgomUk9VVElOR19NT0RFTF9RVUVSWV9DT1NUX0NMQVNTRVNfQ09VTlQQAhIyCi5ST1VUSU5HX01PREVMX1FVRVJZX05PTlpFUk9fQ09TVF9DTEFTU0VTX0NPVU5UEAMSKQolUk9VVElOR19NT0RFTF9RVUVSWV9IT01PR0VORU9VU19DT1NUUxAEEioKJlJPVVRJTkdfTU9ERUxfUVVFUllfQVJDX0NPU1RfRk9SX0NMQVNTEAUSKwonUk9VVElOR19NT0RFTF9RVUVSWV9VTlBFUkZPUk1FRF9QRU5BTFRZEAYSNAowUk9VVElOR19NT0RFTF9RVUVSWV9VTlBFUkZPUk1FRF9QRU5BTFRZX09SX1ZBTFVFEAcSKAokUk9VVElOR19NT0RFTF9RVUVSWV9VTkFSWV9ESU1FTlNJT05TEAgSLworUk9VVElOR19NT0RFTF9RVUVSWV9TT0ZUX09SX1NQQU5fRElNRU5TSU9OUxAJEiwKKFJPVVRJTkdfTU9ERUxfUVVFUllfU0lOR0xFX05PREVTX09GX1RZUEUQChIsCihST1VUSU5HX01PREVMX1FVRVJZX1BBSVJfSU5ESUNFU19PRl9UWVBFEAsSJQohUk9VVElOR19NT0RFTF9RVUVSWV9WRUhJQ0xFX0NMQVNTEAwSLQopUk9VVElOR19NT0RFTF9RVUVSWV9WRUhJQ0xFX0NMQVNTRVNfQ09VTlQQDRIoCiRST1VUSU5HX01PREVMX1FVRVJZX1ZFSElDTEVfT0ZfQ0xBU1MQDhItCilST1VUSU5HX01PREVMX1FVRVJZX1ZJU0lUX1RZUEVfQ09NUE9ORU5UUxAPEioKJlJPVVRJTkdfTU9ERUxfUVVFUllfU09SVEVEX1ZJU0lUX1RZUEVTEBASLAooUk9VVElOR19NT0RFTF9RVUVSWV9TQU1FX1ZFSElDTEVfSU5ESUNFUxAREi4KKlJPVVRJTkdfTU9ERUxfUVVFUllfVkVISUNMRVNfT0ZfU0FNRV9DTEFTUxASEi8KK1JPVVRJTkdfTU9ERUxfUVVFUllfU0FNRV9WRUhJQ0xFX0NMQVNTX0FSQ1MQExIvCitST1VUSU5HX01PREVMX1FVRVJZX1NPUlRFRF9OT0RFX1BSRUNFREVOQ0VTEBQSMwovUk9VVElOR19NT0RFTF9RVUVSWV9ESVNKVU5DVElPTl9NQVhfQ0FSRElOQUxJVFkQFRJECkBST1VUSU5HX01PREVMX1FVRVJZX0hBU19NQVhfQ0FSRElOQUxJVFlfQ09OU1RSQUlORURfRElTSlVOQ1RJT05TEBYSMwovUk9VVElOR19NT0RFTF9RVUVSWV9QRVJGRUNUX0JJTkFSWV9ESVNKVU5DVElPTlMQFxInCiNST1VUSU5HX01PREVMX1FVRVJZX1NJTkdMRVRPTl9OT0RFUxAYEicKI1JPVVRJTkdfTU9ERUxfUVVFUllfVkVISUNMRV9BTExPV0VEEBkSLworUk9VVElOR19NT0RFTF9RVUVSWV9GSVJTVF9TT0xVVElPTl9BUkNfQ09TVBAaEj4KOlJPVVRJTkdfTU9ERUxfUVVFUllfRklSU1RfTUFUQ0hJTkdfUElDS1VQX0RFTElWRVJZX1NJQkxJTkcQGxIsCihST1VUSU5HX01PREVMX1FVRVJZX0FSQ19NT1JFX0NPTlNUUkFJTkVEEBwSKQolUk9VVElOR19NT0RFTF9RVUVSWV9JU19NQVRDSElOR19NT0RFTBAdEi0KKVJPVVRJTkdfTU9ERUxfUVVFUllfUk9VVEVTX0lOVEVSREVQRU5ERU5UEB4q7wIKF1JvdXRpbmdBc3NpZ25tZW50QWN0aW9uEiMKH1JPVVRJTkdfQVNTSUdOTUVOVF9BQ1RJT05fU09MVkUQABIiCh5ST1VUSU5HX0FTU0lHTk1FTlRfQUNUSU9OX1BBQ0sQARIlCiFST1VUSU5HX0FTU0lHTk1FTlRfQUNUSU9OX0NPTVBBQ1QQAhIvCitST1VUSU5HX0FTU0lHTk1FTlRfQUNUSU9OX0NPTVBBQ1RfQU5EX0NIRUNLEAMSKAokUk9VVElOR19BU1NJR05NRU5UX0FDVElPTl9GQVNUX1NPTFZFEAQSLQopUk9VVElOR19BU1NJR05NRU5UX0FDVElPTl9NVUxUSVBMRV9TVEFSVFMQBRIpCiVST1VUSU5HX0FTU0lHTk1FTlRfQUNUSU9OX0xPV0VSX0JPVU5EEAYSLworUk9VVElOR19BU1NJR05NRU5UX0FDVElPTl9DSEVDS19GRUFTSUJJTElUWRAHYgZwcm90bzM"), RoutingMatrixSchema = /* @__PURE__ */ messageDesc(file_routing, 0), RoutingAddDimensionSchema = /* @__PURE__ */ messageDesc(file_routing, 1), RoutingAddDimensionWithVehicleCapacitySchema = /* @__PURE__ */ messageDesc(file_routing, 2), RoutingAddDimensionWithVehicleTransitsSchema = /* @__PURE__ */ messageDesc(file_routing, 3), RoutingAddDimensionWithVehicleTransitAndCapacitySchema = /* @__PURE__ */ messageDesc(file_routing, 4), RoutingPiecewiseLinearFunctionSchema = /* @__PURE__ */ messageDesc(file_routing, 5), RoutingStateDependentMatrixSchema = /* @__PURE__ */ messageDesc(file_routing, 6), RoutingAddDependentDimensionSchema = /* @__PURE__ */ messageDesc(file_routing, 7), RoutingAddConstantDimensionSchema = /* @__PURE__ */ messageDesc(file_routing, 8), RoutingAddVectorDimensionSchema = /* @__PURE__ */ messageDesc(file_routing, 9), RoutingAddMatrixDimensionSchema = /* @__PURE__ */ messageDesc(file_routing, 10);
var RoutingSetSweepArrangerSchema = /* @__PURE__ */ messageDesc(file_routing, 12), RoutingOrderedActivityGroupSchema = /* @__PURE__ */ messageDesc(file_routing, 13), RoutingAddDisjunctionSchema = /* @__PURE__ */ messageDesc(file_routing, 14), RoutingAddPickupAndDeliverySchema = /* @__PURE__ */ messageDesc(file_routing, 15), RoutingAddPickupAndDeliverySetsSchema = /* @__PURE__ */ messageDesc(file_routing, 16), RoutingSetPickupToDeliveryLimitsSchema = /* @__PURE__ */ messageDesc(file_routing, 17), RoutingAddVehicleEqualityConstraintSchema = /* @__PURE__ */ messageDesc(file_routing, 18), RoutingAddCumulLessOrEqualConstraintSchema = /* @__PURE__ */ messageDesc(file_routing, 19), RoutingSetNextValuesSchema = /* @__PURE__ */ messageDesc(file_routing, 20), RoutingSetVehicleValuesSchema = /* @__PURE__ */ messageDesc(file_routing, 21), RoutingSetAllowedVehiclesForIndexSchema = /* @__PURE__ */ messageDesc(file_routing, 22), RoutingSetSlackBoundsSchema = /* @__PURE__ */ messageDesc(file_routing, 23), RoutingSetActiveValuesSchema = /* @__PURE__ */ messageDesc(file_routing, 24), RoutingSetDimensionValueSchema = /* @__PURE__ */ messageDesc(file_routing, 25), RoutingSetCumulBoundsSchema = /* @__PURE__ */ messageDesc(file_routing, 26), RoutingAddNodePrecedenceSchema = /* @__PURE__ */ messageDesc(file_routing, 27), RoutingSetSoftSpanUpperBoundSchema = /* @__PURE__ */ messageDesc(file_routing, 28), RoutingSetQuadraticCostSoftSpanUpperBoundSchema = /* @__PURE__ */ messageDesc(file_routing, 29), RoutingSetArcCostEvaluatorOfVehiclesSchema = /* @__PURE__ */ messageDesc(file_routing, 30), RoutingSetCumulSoftBoundSchema = /* @__PURE__ */ messageDesc(file_routing, 31), RoutingSetMaximumActiveVehiclesSchema = /* @__PURE__ */ messageDesc(file_routing, 32), RoutingSetFixedVehicleCostSchema = /* @__PURE__ */ messageDesc(file_routing, 33), RoutingSetAmortizedVehicleCostsSchema = /* @__PURE__ */ messageDesc(file_routing, 34), RoutingSetVehicleUsedWhenEmptySchema = /* @__PURE__ */ messageDesc(file_routing, 35), RoutingAddSoftSameVehicleConstraintSchema = /* @__PURE__ */ messageDesc(file_routing, 36), RoutingSetPickupDeliveryPolicySchema = /* @__PURE__ */ messageDesc(file_routing, 37), RoutingSetVisitTypeSchema = /* @__PURE__ */ messageDesc(file_routing, 38), RoutingAddHardTypeIncompatibilitySchema = /* @__PURE__ */ messageDesc(file_routing, 39), RoutingAddTemporalTypeIncompatibilitySchema = /* @__PURE__ */ messageDesc(file_routing, 40), RoutingAddTypeRequirementSchema = /* @__PURE__ */ messageDesc(file_routing, 41), RoutingAddFinalizerSchema = /* @__PURE__ */ messageDesc(file_routing, 42), RoutingVariableReferenceSchema = /* @__PURE__ */ messageDesc(file_routing, 43), RoutingSetTabuVarsSchema = /* @__PURE__ */ messageDesc(file_routing, 44), RoutingModifyDomainSchema = /* @__PURE__ */ messageDesc(file_routing, 45);
var RoutingLinearExpressionSchema = /* @__PURE__ */ messageDesc(file_routing, 47), RoutingLinearComparisonSchema = /* @__PURE__ */ messageDesc(file_routing, 48), RoutingAddLinearConstraintSchema = /* @__PURE__ */ messageDesc(file_routing, 49);
var RoutingDomainQuerySchema = /* @__PURE__ */ messageDesc(file_routing, 51), RoutingDomainResultSchema = /* @__PURE__ */ messageDesc(file_routing, 52), RoutingModelOperationSchema = /* @__PURE__ */ messageDesc(file_routing, 53);
var RoutingSetPiecewiseCostSchema = /* @__PURE__ */ messageDesc(file_routing, 55), RoutingModelQuerySchema = /* @__PURE__ */ messageDesc(file_routing, 56);
var RoutingModelInspectionSchema = /* @__PURE__ */ messageDesc(file_routing, 59), RoutingDimensionQuerySchema = /* @__PURE__ */ messageDesc(file_routing, 60), RoutingAddForbiddenIntervalsSchema = /* @__PURE__ */ messageDesc(file_routing, 61);
var RoutingDimensionInspectionSchema = /* @__PURE__ */ messageDesc(file_routing, 63);
var RoutingAddRouteConstraintSchema = /* @__PURE__ */ messageDesc(file_routing, 65);
var RoutingPickupDeliveryInspectionSchema = /* @__PURE__ */ messageDesc(file_routing, 67), RoutingBreakInspectionRequestSchema = /* @__PURE__ */ messageDesc(file_routing, 68);
var RoutingBreakConfigurationSchema = /* @__PURE__ */ messageDesc(file_routing, 70), RoutingRouteSchema = /* @__PURE__ */ messageDesc(file_routing, 71), RoutingInitialAssignmentSchema = /* @__PURE__ */ messageDesc(file_routing, 72), RoutingAssignmentSnapshotSchema = /* @__PURE__ */ messageDesc(file_routing, 73);
var RoutingRouteLocksSchema = /* @__PURE__ */ messageDesc(file_routing, 75), RoutingPreAssignmentSchema = /* @__PURE__ */ messageDesc(file_routing, 76), RoutingCumulOptimizersSchema = /* @__PURE__ */ messageDesc(file_routing, 77), RoutingSearchStatisticsSchema = /* @__PURE__ */ messageDesc(file_routing, 78), RoutingSolutionSchema = /* @__PURE__ */ messageDesc(file_routing, 79), RoutingBridgeRequestSchema = /* @__PURE__ */ messageDesc(file_routing, 80), RoutingSetPathEnergyCostsSchema = /* @__PURE__ */ messageDesc(file_routing, 81), RoutingAddSameActivityGroupSchema = /* @__PURE__ */ messageDesc(file_routing, 82);
var RoutingActivityGroupsSchema = /* @__PURE__ */ messageDesc(file_routing, 84);
var RoutingAssignmentVariableSchema = /* @__PURE__ */ messageDesc(file_routing, 86), RoutingRouteCostSchema = /* @__PURE__ */ messageDesc(file_routing, 87), RoutingBridgeResponseSchema = /* @__PURE__ */ messageDesc(file_routing, 88), RoutingAddBreakIntervalSchema = /* @__PURE__ */ messageDesc(file_routing, 89), RoutingSetBreakIntervalsSchema = /* @__PURE__ */ messageDesc(file_routing, 90), RoutingSetBreakDistanceDurationSchema = /* @__PURE__ */ messageDesc(file_routing, 91), RoutingBreakAssignmentSchema = /* @__PURE__ */ messageDesc(file_routing, 92), RoutingSolveEventSchema = /* @__PURE__ */ messageDesc(file_routing, 93);
var RoutingResourceGroupSchema = /* @__PURE__ */ messageDesc(file_routing, 96), RoutingResourceAssignmentSchema = /* @__PURE__ */ messageDesc(file_routing, 97);
var RoutingResourceInspectionSchema = /* @__PURE__ */ messageDesc(file_routing, 100), RoutingBooleanExpressionSchema = /* @__PURE__ */ messageDesc(file_routing, 101), RoutingAddBooleanVariableSchema = /* @__PURE__ */ messageDesc(file_routing, 102), RoutingAddBooleanConstraintSchema = /* @__PURE__ */ messageDesc(file_routing, 103), RoutingAddIntegerExpressionSchema = /* @__PURE__ */ messageDesc(file_routing, 104);

// lib/routing/protocol.ts
var routingDimensionValueKinds = {
  spanUpperBound: 1 /* SPAN_UPPER_BOUND */,
  spanCost: 2 /* SPAN_COST */,
  slackCost: 3 /* SLACK_COST */,
  globalSpanCost: 4 /* GLOBAL_SPAN_COST */
};
function bridgeMatrix(values, dimension, routingIndices = !0, unary = !1) {
  return create(RoutingMatrixSchema, {
    values: [...values],
    dimension,
    routingIndices,
    unary
  });
}
function bridgeVariable(variable) {
  return create(RoutingVariableReferenceSchema, { ...variable, index: BigInt(toIndex(variable.index)) });
}
function bridgeExpression(expression) {
  return create(RoutingLinearExpressionSchema, {
    offset: expression.offset,
    terms: expression.terms.map((term) => ({ variable: bridgeVariable(term.variable), coefficient: term.coefficient }))
  });
}
function decodeVariable(variable) {
  if (!variable) throw new Error("Routing operation has no variable reference.");
  return {
    kind: variable.kind,
    dimensionName: variable.dimensionName,
    index: toIndex(variable.index),
    ...variable.kind === 10 /* ROUTING_VARIABLE_RESOURCE */ ? { resourceGroup: variable.resourceGroup ?? 0 } : {}
  };
}
function decodeExpression(expression) {
  if (!expression) throw new Error("Routing constraint has no expression.");
  return { offset: expression.offset, terms: expression.terms.map((term) => ({ variable: decodeVariable(term.variable), coefficient: term.coefficient })) };
}
function bridgeBoolean(expression) {
  let kind = { constant: 1, variable: 2, comparison: 3, and: 4, or: 5, not: 6 }[expression.kind];
  return create(RoutingBooleanExpressionSchema, {
    kind,
    ...expression.kind === "constant" ? { value: expression.value } : {},
    ...expression.kind === "variable" ? { variable: bridgeVariable(expression.variable) } : {},
    ...expression.kind === "comparison" ? { comparison: {
      left: bridgeExpression(expression.comparison.left),
      right: bridgeExpression(expression.comparison.right),
      comparison: expression.comparison.comparison
    } } : {},
    ..."operands" in expression ? { operands: expression.operands.map(bridgeBoolean) } : {}
  });
}
function decodeBoolean(expression) {
  if (!expression) throw new Error("Routing Boolean expression is missing.");
  switch (expression.kind) {
    case 1:
      return { kind: "constant", value: expression.value };
    case 2:
      return { kind: "variable", variable: decodeVariable(expression.variable) };
    case 3: {
      let comparison = expression.comparison;
      if (!comparison) throw new Error("Routing Boolean comparison is missing.");
      return { kind: "comparison", comparison: { left: decodeExpression(comparison.left), right: decodeExpression(comparison.right), comparison: comparison.comparison } };
    }
    case 4:
    case 5:
    case 6:
      return { kind: expression.kind === 4 ? "and" : expression.kind === 5 ? "or" : "not", operands: expression.operands.map(decodeBoolean) };
    default:
      throw new Error("Unsupported Routing Boolean expression.");
  }
}
function encodeModelOperation(operation, dimension) {
  switch (operation.type) {
    case "setTabuVars":
      return create(RoutingModelOperationSchema, { operation: { case: "setTabuVars", value: create(
        RoutingSetTabuVarsSchema,
        { variables: operation.variables?.map(bridgeVariable), reset: operation.variables === null }
      ) } });
    case "setSweepArranger":
      return create(RoutingModelOperationSchema, { operation: { case: "setSweepArranger", value: create(RoutingSetSweepArrangerSchema, operation) } });
    case "addOrderedActivityGroup":
      return create(RoutingModelOperationSchema, { operation: { case: "addOrderedActivityGroup", value: create(RoutingOrderedActivityGroupSchema, operation) } });
    case "ignoreDisjunctionsAlreadyForcedToZero":
      return create(RoutingModelOperationSchema, { operation: { case: "ignoreDisjunctionsAlreadyForcedToZero", value: !0 } });
    case "addForbiddenIntervals":
      return create(RoutingModelOperationSchema, { operation: { case: "addForbiddenIntervals", value: create(RoutingAddForbiddenIntervalsSchema, operation) } });
    case "setPiecewiseCost":
      return create(RoutingModelOperationSchema, { operation: { case: "setPiecewiseCost", value: create(RoutingSetPiecewiseCostSchema, operation) } });
    case "addRouteConstraint":
      return create(RoutingModelOperationSchema, { operation: { case: "addRouteConstraint", value: create(RoutingAddRouteConstraintSchema, operation) } });
    case "setFirstSolutionEvaluator":
      return create(RoutingModelOperationSchema, { operation: { case: "setFirstSolutionEvaluator", value: bridgeMatrix(operation.transitMatrix, dimension) } });
    case "setPrimaryConstrainedDimension":
      return create(RoutingModelOperationSchema, { operation: { case: "setPrimaryConstrainedDimension", value: operation.dimensionName } });
    case "setPathEnergyCosts":
      return create(RoutingModelOperationSchema, { operation: { case: "setPathEnergyCosts", value: create(RoutingSetPathEnergyCostsSchema, operation) } });
    case "addSameActivityGroup":
      return create(RoutingModelOperationSchema, { operation: { case: "addSameActivityGroup", value: create(RoutingAddSameActivityGroupSchema, operation) } });
    case "addBreakInterval":
      return create(RoutingModelOperationSchema, { operation: { case: "addBreakInterval", value: create(RoutingAddBreakIntervalSchema, operation) } });
    case "setBreakIntervals":
      return create(RoutingModelOperationSchema, { operation: { case: "setBreakIntervals", value: create(RoutingSetBreakIntervalsSchema, {
        dimensionName: operation.dimensionName,
        vehicle: operation.vehicle,
        intervals: operation.intervals,
        preTravelHandle: operation.preTravelHandle,
        postTravelHandle: operation.postTravelHandle,
        preTravel: operation.preTravel && bridgeMatrix(operation.preTravel, dimension),
        postTravel: operation.postTravel && bridgeMatrix(operation.postTravel, dimension)
      }) } });
    case "setBreakDistanceDuration":
      return create(RoutingModelOperationSchema, { operation: { case: "setBreakDistanceDuration", value: create(RoutingSetBreakDistanceDurationSchema, operation) } });
    case "addIntegerExpression":
      return create(RoutingModelOperationSchema, { operation: { case: "addIntegerExpression", value: create(RoutingAddIntegerExpressionSchema, {
        index: operation.index,
        kind: operation.kind,
        operands: operation.operands.map(bridgeExpression)
      }) } });
    case "addBooleanVariable":
      return create(RoutingModelOperationSchema, { operation: { case: "addBooleanVariable", value: create(RoutingAddBooleanVariableSchema, {
        index: operation.index,
        expression: bridgeBoolean(operation.expression)
      }) } });
    case "addBooleanConstraint":
      return create(RoutingModelOperationSchema, { operation: { case: "addBooleanConstraint", value: create(RoutingAddBooleanConstraintSchema, { expression: bridgeBoolean(operation.expression) }) } });
    case "modifyDomain":
      return create(RoutingModelOperationSchema, { operation: { case: "modifyDomain", value: create(RoutingModifyDomainSchema, {
        variable: bridgeVariable(operation.variable),
        action: operation.action,
        lower: operation.lower,
        upper: operation.upper,
        values: operation.values
      }) } });
    case "addLinearConstraint":
      return create(RoutingModelOperationSchema, { operation: { case: "addLinearConstraint", value: create(RoutingAddLinearConstraintSchema, {
        left: bridgeExpression(operation.left),
        right: bridgeExpression(operation.right),
        comparison: operation.comparison,
        booleanConditions: operation.booleanConditions?.map(bridgeBoolean),
        conditions: operation.conditions?.map((condition) => create(RoutingLinearComparisonSchema, {
          left: bridgeExpression(condition.left),
          right: bridgeExpression(condition.right),
          comparison: condition.comparison
        }))
      }) } });
    case "addFinalizer":
      return create(RoutingModelOperationSchema, { operation: { case: "addFinalizer", value: create(RoutingAddFinalizerSchema, {
        variableKind: operation.variableKind,
        dimensionName: operation.dimensionName,
        index: BigInt(toIndex(operation.index)),
        resourceGroup: operation.resourceGroup,
        kind: operation.kind,
        target: toInt64(operation.target),
        weight: operation.weight === void 0 ? void 0 : toInt64(operation.weight)
      }) } });
    case "setNextValues":
      return create(RoutingModelOperationSchema, { operation: { case: "setNextValues", value: create(RoutingSetNextValuesSchema, {
        index: BigInt(toIndex(operation.index, "successor variable index")),
        values: Array.from(operation.values, (value) => BigInt(toIndex(value, "successor value")))
      }) } });
    case "setVehicleValues":
      return create(RoutingModelOperationSchema, { operation: { case: "setVehicleValues", value: create(RoutingSetVehicleValuesSchema, {
        index: BigInt(toIndex(operation.index, "vehicle variable index")),
        values: Array.from(operation.values, (value) => {
          let exact = toInt64(value, "vehicle domain value");
          if (exact < -1n || exact > 2147483647n) throw new RangeError("Invalid vehicle domain value.");
          return Number(exact);
        })
      }) } });
    case "setAllowedVehiclesForIndex":
      return create(RoutingModelOperationSchema, { operation: { case: "setAllowedVehiclesForIndex", value: create(RoutingSetAllowedVehiclesForIndexSchema, {
        vehicles: operation.vehicles.map((vehicle) => toIndex(vehicle, "eligible vehicle", 2147483647)),
        index: BigInt(toIndex(operation.index, "eligibility index"))
      }) } });
    case "setActiveValues":
      return create(RoutingModelOperationSchema, { operation: { case: "setActiveValues", value: create(RoutingSetActiveValuesSchema, {
        index: BigInt(toIndex(operation.index, "active variable index")),
        values: Array.from(operation.values, (value) => toIndex(value, "active domain value", 1))
      }) } });
    case "setSlackBounds":
      return create(RoutingModelOperationSchema, { operation: { case: "setSlackBounds", value: create(RoutingSetSlackBoundsSchema, {
        dimensionName: operation.dimensionName,
        index: BigInt(toIndex(operation.index, "slack index")),
        lower: toInt64(operation.lower),
        upper: toInt64(operation.upper)
      }) } });
    case "setDimensionValue":
      return create(RoutingModelOperationSchema, { operation: { case: "setDimensionValue", value: create(RoutingSetDimensionValueSchema, {
        dimensionName: operation.dimensionName,
        kind: routingDimensionValueKinds[operation.setting],
        value: toInt64(operation.value),
        vehicle: operation.vehicle === void 0 ? void 0 : toIndex(operation.vehicle, "dimension vehicle", 2147483647)
      }) } });
    case "setMaximumActiveVehicles":
      return create(RoutingModelOperationSchema, { operation: { case: "setMaximumActiveVehicles", value: create(RoutingSetMaximumActiveVehiclesSchema, {
        maximum: toIndex(operation.maximum, "maximum active vehicles", 2147483647)
      }) } });
    case "setFixedVehicleCost":
      return create(RoutingModelOperationSchema, { operation: { case: "setFixedVehicleCost", value: create(RoutingSetFixedVehicleCostSchema, {
        cost: toInt64(operation.cost),
        vehicle: toIndex(operation.vehicle, "fixed-cost vehicle", 2147483647)
      }) } });
    case "setAmortizedVehicleCosts":
      return create(RoutingModelOperationSchema, { operation: { case: "setAmortizedVehicleCosts", value: create(RoutingSetAmortizedVehicleCostsSchema, {
        linear: toInt64(operation.linear),
        quadratic: toInt64(operation.quadratic),
        vehicle: toIndex(operation.vehicle, "amortized-cost vehicle", 2147483647)
      }) } });
    case "setVehicleUsedWhenEmpty":
      return create(RoutingModelOperationSchema, { operation: { case: "setVehicleUsedWhenEmpty", value: create(RoutingSetVehicleUsedWhenEmptySchema, {
        isUsed: operation.isUsed,
        vehicle: toIndex(operation.vehicle, "empty-route vehicle", 2147483647)
      }) } });
    case "setCumulSoftBound":
      return create(RoutingModelOperationSchema, { operation: { case: "setCumulSoftBound", value: create(RoutingSetCumulSoftBoundSchema, {
        dimensionName: operation.dimensionName,
        index: BigInt(toIndex(operation.index, "soft cumul index")),
        bound: toInt64(operation.bound),
        coefficient: toInt64(operation.coefficient),
        lower: operation.lower
      }) } });
    case "setCumulBounds":
      return create(RoutingModelOperationSchema, { operation: { case: "setCumulBounds", value: create(RoutingSetCumulBoundsSchema, {
        dimensionName: operation.dimensionName,
        index: BigInt(toIndex(operation.index, "cumul index")),
        lower: toInt64(operation.lower),
        upper: toInt64(operation.upper)
      }) } });
    case "addNodePrecedence":
      return create(RoutingModelOperationSchema, { operation: { case: "addNodePrecedence", value: create(RoutingAddNodePrecedenceSchema, {
        dimensionName: operation.dimensionName,
        first: BigInt(toIndex(operation.first, "precedence first index")),
        second: BigInt(toIndex(operation.second, "precedence second index")),
        offset: operation.offset,
        performedConstraint: operation.performedConstraint
      }) } });
    case "setArcCostEvaluatorOfVehicles":
      return create(RoutingModelOperationSchema, { operation: { case: "setArcCostEvaluatorOfVehicles", value: create(RoutingSetArcCostEvaluatorOfVehiclesSchema, {
        transitMatrix: bridgeMatrix(operation.transitMatrix, dimension),
        vehicles: operation.vehicles
      }) } });
    case "addDimension":
      return create(RoutingModelOperationSchema, { operation: { case: "addDimension", value: create(RoutingAddDimensionSchema, {
        transitMatrix: bridgeMatrix(operation.transitMatrix, dimension, !0, operation.unaryTransit),
        slackMax: operation.slackMax,
        capacity: operation.capacity,
        fixStartCumulToZero: operation.fixStartCumulToZero,
        name: operation.name
      }) } });
    case "addDimensionWithVehicleCapacity":
      return create(RoutingModelOperationSchema, { operation: { case: "addDimensionWithVehicleCapacity", value: create(RoutingAddDimensionWithVehicleCapacitySchema, {
        transitMatrix: bridgeMatrix(operation.transitMatrix, dimension, !0, operation.unaryTransit),
        slackMax: operation.slackMax,
        capacities: operation.capacities,
        fixStartCumulToZero: operation.fixStartCumulToZero,
        name: operation.name
      }) } });
    case "addDimensionWithVehicleTransits":
      return create(RoutingModelOperationSchema, { operation: { case: "addDimensionWithVehicleTransits", value: create(RoutingAddDimensionWithVehicleTransitsSchema, {
        transitMatrices: operation.transitMatrices.map((matrix, i) => bridgeMatrix(matrix, dimension, !0, operation.unaryTransits?.[i])),
        slackMax: operation.slackMax,
        capacity: operation.capacity,
        fixStartCumulToZero: operation.fixStartCumulToZero,
        name: operation.name
      }) } });
    case "addTypeRequirement":
      return create(RoutingModelOperationSchema, { operation: { case: "addTypeRequirement", value: create(RoutingAddTypeRequirementSchema, {
        kind: operation.kind,
        dependentType: operation.dependentType,
        requiredTypeAlternatives: operation.requiredTypeAlternatives
      }) } });
    case "setVisitType":
      return create(RoutingModelOperationSchema, { operation: { case: "setVisitType", value: create(RoutingSetVisitTypeSchema, {
        index: BigInt(operation.index),
        type: operation.visitType,
        policy: operation.policy
      }) } });
    case "addHardTypeIncompatibility":
      return create(RoutingModelOperationSchema, { operation: { case: "addHardTypeIncompatibility", value: create(RoutingAddHardTypeIncompatibilitySchema, {
        type1: operation.type1,
        type2: operation.type2
      }) } });
    case "addTemporalTypeIncompatibility":
      return create(RoutingModelOperationSchema, { operation: { case: "addTemporalTypeIncompatibility", value: create(RoutingAddTemporalTypeIncompatibilitySchema, {
        type1: operation.type1,
        type2: operation.type2
      }) } });
    case "addDimensionWithVehicleTransitAndCapacity":
      return create(RoutingModelOperationSchema, { operation: { case: "addDimensionWithVehicleTransitAndCapacity", value: create(RoutingAddDimensionWithVehicleTransitAndCapacitySchema, {
        transitMatrices: operation.transitMatrices.map((matrix, i) => bridgeMatrix(matrix, dimension, !0, operation.unaryTransits?.[i])),
        slackMax: operation.slackMax,
        capacities: operation.capacities,
        fixStartCumulToZero: operation.fixStartCumulToZero,
        name: operation.name
      }) } });
    case "addDependentDimension":
      return create(RoutingModelOperationSchema, { operation: { case: "addDependentDimension", value: create(RoutingAddDependentDimensionSchema, {
        transitMatrices: operation.transitMatrices.map((matrix, i) => bridgeMatrix(matrix, dimension, !0, operation.unaryTransits?.[i])),
        dependentMatrices: operation.dependentMatrices.map((matrix) => create(RoutingStateDependentMatrixSchema, {
          domainStart: matrix.domainStart,
          domainEnd: matrix.domainEnd,
          functions: matrix.functions.map((fn) => create(RoutingPiecewiseLinearFunctionSchema, fn))
        })),
        baseDimension: operation.baseDimension,
        slackMax: operation.slackMax,
        capacities: operation.capacities,
        fixStartCumulToZero: operation.fixStartCumulToZero,
        name: operation.name
      }) } });
    case "addConstantDimension":
      return create(RoutingModelOperationSchema, { operation: { case: "addConstantDimension", value: create(RoutingAddConstantDimensionSchema, {
        value: operation.value,
        capacity: operation.capacity,
        slackMax: operation.slackMax,
        fixStartCumulToZero: operation.fixStartCumulToZero,
        name: operation.name
      }) } });
    case "addVectorDimension":
      return create(RoutingModelOperationSchema, { operation: { case: "addVectorDimension", value: create(RoutingAddVectorDimensionSchema, {
        values: operation.values,
        capacity: operation.capacity,
        fixStartCumulToZero: operation.fixStartCumulToZero,
        name: operation.name
      }) } });
    case "addMatrixDimension":
      return create(RoutingModelOperationSchema, { operation: { case: "addMatrixDimension", value: create(RoutingAddMatrixDimensionSchema, {
        matrix: bridgeMatrix(operation.matrix.flat(), operation.matrix.length, !1),
        capacity: operation.capacity,
        fixStartCumulToZero: operation.fixStartCumulToZero,
        name: operation.name
      }) } });
    case "addSoftSameVehicleConstraint":
      return create(RoutingModelOperationSchema, { operation: { case: "addSoftSameVehicleConstraint", value: create(RoutingAddSoftSameVehicleConstraintSchema, {
        indices: operation.indices.map((index) => BigInt(toIndex(index, "soft same-vehicle index"))),
        cost: toInt64(operation.cost)
      }) } });
    case "setPickupDeliveryPolicy":
      return create(RoutingModelOperationSchema, { operation: { case: "setPickupDeliveryPolicy", value: create(RoutingSetPickupDeliveryPolicySchema, {
        policy: toIndex(operation.policy, "pickup/delivery policy", 2),
        vehicle: toIndex(operation.vehicle, "pickup/delivery vehicle", 2147483647)
      }) } });
    case "addDisjunction":
      return create(RoutingModelOperationSchema, { operation: { case: "addDisjunction", value: create(RoutingAddDisjunctionSchema, {
        indices: bridgeIndices(operation.indices, "disjunction indices"),
        penalty: operation.penalty,
        maxCardinality: operation.maxCardinality === void 0 ? void 0 : toInt64(operation.maxCardinality),
        penaltyCostBehavior: operation.penaltyCostBehavior === void 0 ? void 0 : toIndex(operation.penaltyCostBehavior, "disjunction penalty behavior", 1)
      }) } });
    case "addPickupAndDeliverySets":
      return create(RoutingModelOperationSchema, { operation: { case: "addPickupAndDeliverySets", value: create(RoutingAddPickupAndDeliverySetsSchema, {
        pickupDisjunction: toIndex(operation.pickupDisjunction, "pickup disjunction", 2147483647),
        deliveryDisjunction: toIndex(operation.deliveryDisjunction, "delivery disjunction", 2147483647)
      }) } });
    case "setPickupToDeliveryLimits":
      return create(RoutingModelOperationSchema, { operation: { case: "setPickupToDeliveryLimits", value: create(RoutingSetPickupToDeliveryLimitsSchema, {
        dimensionName: operation.dimensionName,
        pairIndex: toIndex(operation.pairIndex, "pickup/delivery pair", 2147483647),
        limits: operation.limits.map((value) => toInt64(value, "pickup/delivery limit"))
      }) } });
    case "addPickupAndDelivery":
      return create(RoutingModelOperationSchema, { operation: { case: "addPickupAndDelivery", value: create(RoutingAddPickupAndDeliverySchema, {
        pickup: BigInt(toIndex(operation.pickup, "pickup index")),
        delivery: BigInt(toIndex(operation.delivery, "delivery index"))
      }) } });
    case "addVehicleEqualityConstraint":
      return create(RoutingModelOperationSchema, { operation: { case: "addVehicleEqualityConstraint", value: create(RoutingAddVehicleEqualityConstraintSchema, {
        left: BigInt(toIndex(operation.left, "left index")),
        right: BigInt(toIndex(operation.right, "right index"))
      }) } });
    case "addCumulLessOrEqualConstraint":
      return create(RoutingModelOperationSchema, { operation: { case: "addCumulLessOrEqualConstraint", value: create(RoutingAddCumulLessOrEqualConstraintSchema, {
        dimensionName: operation.dimensionName,
        left: BigInt(toIndex(operation.left, "left index")),
        right: BigInt(toIndex(operation.right, "right index"))
      }) } });
    case "setSoftSpanUpperBound":
      return create(RoutingModelOperationSchema, { operation: { case: "setSoftSpanUpperBound", value: create(RoutingSetSoftSpanUpperBoundSchema, {
        dimensionName: operation.dimensionName,
        bound: operation.bound,
        cost: operation.cost,
        vehicle: operation.vehicle
      }) } });
    case "setQuadraticCostSoftSpanUpperBound":
      return create(RoutingModelOperationSchema, { operation: { case: "setQuadraticCostSoftSpanUpperBound", value: create(RoutingSetQuadraticCostSoftSpanUpperBoundSchema, {
        dimensionName: operation.dimensionName,
        bound: operation.bound,
        cost: operation.cost,
        vehicle: operation.vehicle
      }) } });
  }
}
function indices(values, label) {
  return values.map((value, index) => toIndex(value, `${label}[${index}]`));
}
function bridgeIndices(values, label) {
  return values.map((value, index) => BigInt(toIndex(value, `${label}[${index}]`)));
}
function decodeMatrix(values, dimension) {
  let flat = [...values];
  return Array.from(
    { length: dimension },
    (_, row) => flat.slice(row * dimension, (row + 1) * dimension)
  );
}
function decodeModelOperation(input) {
  switch (input.operation.case) {
    case "setTabuVars":
      return { type: "setTabuVars", variables: input.operation.value.reset ? null : input.operation.value.variables.map(decodeVariable) };
    case "setSweepArranger":
      return { type: "setSweepArranger", points: input.operation.value.points.map(({ x, y }) => ({ x, y })) };
    case "addOrderedActivityGroup":
      return { type: "addOrderedActivityGroup", disjunctions: [...input.operation.value.disjunctions] };
    case "ignoreDisjunctionsAlreadyForcedToZero":
      return { type: "ignoreDisjunctionsAlreadyForcedToZero" };
    case "addForbiddenIntervals": {
      let value = input.operation.value;
      return { type: "addForbiddenIntervals", dimensionName: value.dimensionName, index: value.index, intervals: value.intervals.map(({ start, end }) => ({ start, end })) };
    }
    case "setPiecewiseCost": {
      let value = input.operation.value;
      return { type: "setPiecewiseCost", dimensionName: value.dimensionName, index: value.index, segments: value.segments.map(({ pointX, pointY, slope, otherPointX }) => ({ pointX, pointY, slope, otherPointX })) };
    }
    case "addRouteConstraint":
      return { type: "addRouteConstraint", evaluator: input.operation.value.evaluator, costsAreHomogeneousAcrossVehicles: input.operation.value.costsAreHomogeneousAcrossVehicles };
    case "setFirstSolutionEvaluator":
      return { type: "setFirstSolutionEvaluator", transitMatrix: BigInt64Array.from(input.operation.value.values) };
    case "setPrimaryConstrainedDimension":
      return { type: "setPrimaryConstrainedDimension", dimensionName: input.operation.value };
    case "addBreakInterval": {
      let value = input.operation.value;
      return {
        type: "addBreakInterval",
        index: value.index,
        startMin: value.startMin,
        startMax: value.startMax,
        duration: value.duration,
        optional: value.optional,
        name: value.name
      };
    }
    case "setPathEnergyCosts": {
      let value = input.operation.value;
      return {
        type: "setPathEnergyCosts",
        force: value.force,
        distance: value.distance,
        threshold: value.threshold,
        costBelow: value.costBelow,
        costAbove: value.costAbove,
        vehicle: value.vehicle
      };
    }
    case "addSameActivityGroup":
      return { type: "addSameActivityGroup", indices: input.operation.value.indices };
    case "setBreakIntervals": {
      let value = input.operation.value;
      return {
        type: "setBreakIntervals",
        dimensionName: value.dimensionName,
        vehicle: value.vehicle,
        intervals: value.intervals,
        preTravel: value.preTravel?.values,
        postTravel: value.postTravel?.values,
        ...value.preTravelHandle === void 0 ? {} : { preTravelHandle: value.preTravelHandle },
        ...value.postTravelHandle === void 0 ? {} : { postTravelHandle: value.postTravelHandle }
      };
    }
    case "setBreakDistanceDuration": {
      let value = input.operation.value;
      return {
        type: "setBreakDistanceDuration",
        dimensionName: value.dimensionName,
        vehicle: value.vehicle,
        distance: value.distance,
        duration: value.duration
      };
    }
    case "addIntegerExpression":
      return { type: "addIntegerExpression", index: input.operation.value.index, kind: input.operation.value.kind, operands: input.operation.value.operands.map(decodeExpression) };
    case "addBooleanVariable":
      return { type: "addBooleanVariable", index: input.operation.value.index, expression: decodeBoolean(input.operation.value.expression) };
    case "addBooleanConstraint":
      return { type: "addBooleanConstraint", expression: decodeBoolean(input.operation.value.expression) };
    case "modifyDomain": {
      let value = input.operation.value;
      return {
        type: "modifyDomain",
        variable: decodeVariable(value.variable),
        action: value.action,
        lower: value.lower,
        upper: value.upper,
        values: value.values
      };
    }
    case "addLinearConstraint": {
      let value = input.operation.value;
      return {
        type: "addLinearConstraint",
        left: decodeExpression(value.left),
        right: decodeExpression(value.right),
        comparison: value.comparison,
        ...value.booleanConditions.length ? { booleanConditions: value.booleanConditions.map(decodeBoolean) } : {},
        ...value.conditions.length ? { conditions: value.conditions.map((condition) => ({
          left: decodeExpression(condition.left),
          right: decodeExpression(condition.right),
          comparison: condition.comparison
        })) } : {}
      };
    }
    case "addFinalizer": {
      let value = input.operation.value;
      return {
        type: "addFinalizer",
        variableKind: value.variableKind,
        dimensionName: value.dimensionName,
        index: toIndex(value.index),
        ...value.variableKind === 10 /* ROUTING_VARIABLE_RESOURCE */ ? { resourceGroup: value.resourceGroup } : {},
        kind: value.kind,
        target: value.target,
        ...value.weight === void 0 ? {} : { weight: value.weight }
      };
    }
    case "setNextValues": {
      let value = input.operation.value;
      return {
        type: "setNextValues",
        index: toIndex(value.index, "successor variable index"),
        values: indices(value.values, "successor values")
      };
    }
    case "setVehicleValues": {
      let value = input.operation.value;
      return {
        type: "setVehicleValues",
        index: toIndex(value.index, "vehicle variable index"),
        values: value.values
      };
    }
    case "setAllowedVehiclesForIndex": {
      let value = input.operation.value;
      return {
        type: "setAllowedVehiclesForIndex",
        vehicles: value.vehicles,
        index: toIndex(value.index, "eligibility index")
      };
    }
    case "setActiveValues": {
      let value = input.operation.value;
      return {
        type: "setActiveValues",
        index: toIndex(value.index, "active variable index"),
        values: value.values.map((item) => toIndex(item, "active domain value", 1))
      };
    }
    case "setSlackBounds": {
      let value = input.operation.value;
      return {
        type: "setSlackBounds",
        dimensionName: value.dimensionName,
        index: toIndex(value.index, "slack index"),
        lower: value.lower,
        upper: value.upper
      };
    }
    case "setDimensionValue": {
      let value = input.operation.value, setting = Object.keys(routingDimensionValueKinds).find((key2) => routingDimensionValueKinds[key2] === value.kind);
      if (!setting) throw new Error("Routing dimension setting has an invalid kind.");
      return {
        type: "setDimensionValue",
        dimensionName: value.dimensionName,
        setting,
        value: value.value,
        vehicle: value.vehicle === void 0 ? void 0 : toIndex(value.vehicle, "dimension vehicle", 2147483647)
      };
    }
    case "setMaximumActiveVehicles": {
      let value = input.operation.value;
      return { type: "setMaximumActiveVehicles", maximum: toIndex(value.maximum, "maximum active vehicles", 2147483647) };
    }
    case "setFixedVehicleCost": {
      let value = input.operation.value;
      return { type: "setFixedVehicleCost", cost: value.cost, vehicle: toIndex(value.vehicle, "fixed-cost vehicle", 2147483647) };
    }
    case "setAmortizedVehicleCosts": {
      let value = input.operation.value;
      return { type: "setAmortizedVehicleCosts", linear: value.linear, quadratic: value.quadratic, vehicle: toIndex(value.vehicle, "amortized-cost vehicle", 2147483647) };
    }
    case "setVehicleUsedWhenEmpty": {
      let value = input.operation.value;
      return { type: "setVehicleUsedWhenEmpty", isUsed: value.isUsed, vehicle: toIndex(value.vehicle, "empty-route vehicle", 2147483647) };
    }
    case "setCumulSoftBound": {
      let value = input.operation.value;
      return {
        type: "setCumulSoftBound",
        dimensionName: value.dimensionName,
        index: toIndex(value.index, "soft cumul index"),
        bound: value.bound,
        coefficient: value.coefficient,
        lower: value.lower
      };
    }
    case "setCumulBounds": {
      let value = input.operation.value;
      return {
        type: "setCumulBounds",
        dimensionName: value.dimensionName,
        index: toIndex(value.index, "cumul index"),
        lower: value.lower,
        upper: value.upper
      };
    }
    case "addNodePrecedence": {
      let value = input.operation.value;
      return {
        type: "addNodePrecedence",
        dimensionName: value.dimensionName,
        first: toIndex(value.first, "precedence first index"),
        second: toIndex(value.second, "precedence second index"),
        offset: value.offset,
        performedConstraint: value.performedConstraint
      };
    }
    case "setArcCostEvaluatorOfVehicles": {
      let value = input.operation.value;
      return { type: "setArcCostEvaluatorOfVehicles", transitMatrix: new BigInt64Array(value.transitMatrix?.values ?? []), vehicles: value.vehicles };
    }
    case "addDimension": {
      let value = input.operation.value;
      return { type: "addDimension", ...value.transitMatrix?.unary ? { unaryTransit: !0 } : {}, transitMatrix: new BigInt64Array(value.transitMatrix?.values ?? []), slackMax: value.slackMax, capacity: value.capacity, fixStartCumulToZero: value.fixStartCumulToZero, name: value.name };
    }
    case "addDimensionWithVehicleCapacity": {
      let value = input.operation.value;
      return { type: "addDimensionWithVehicleCapacity", ...value.transitMatrix?.unary ? { unaryTransit: !0 } : {}, transitMatrix: new BigInt64Array(value.transitMatrix?.values ?? []), slackMax: value.slackMax, capacities: value.capacities, fixStartCumulToZero: value.fixStartCumulToZero, name: value.name };
    }
    case "addDimensionWithVehicleTransits": {
      let value = input.operation.value;
      return { type: "addDimensionWithVehicleTransits", ...value.transitMatrices.some((item) => item.unary) ? { unaryTransits: value.transitMatrices.map((item) => item.unary) } : {}, transitMatrices: value.transitMatrices.map((item) => new BigInt64Array(item.values)), slackMax: value.slackMax, capacity: value.capacity, fixStartCumulToZero: value.fixStartCumulToZero, name: value.name };
    }
    case "addTypeRequirement": {
      let value = input.operation.value;
      return { type: "addTypeRequirement", kind: value.kind, dependentType: value.dependentType, requiredTypeAlternatives: value.requiredTypeAlternatives };
    }
    case "setVisitType": {
      let value = input.operation.value;
      return { type: "setVisitType", index: toIndex(value.index), visitType: value.type, policy: value.policy };
    }
    case "addHardTypeIncompatibility": {
      let value = input.operation.value;
      return { type: "addHardTypeIncompatibility", type1: value.type1, type2: value.type2 };
    }
    case "addTemporalTypeIncompatibility": {
      let value = input.operation.value;
      return { type: "addTemporalTypeIncompatibility", type1: value.type1, type2: value.type2 };
    }
    case "addDimensionWithVehicleTransitAndCapacity": {
      let value = input.operation.value;
      return { type: "addDimensionWithVehicleTransitAndCapacity", ...value.transitMatrices.some((item) => item.unary) ? { unaryTransits: value.transitMatrices.map((item) => item.unary) } : {}, transitMatrices: value.transitMatrices.map((item) => new BigInt64Array(item.values)), slackMax: value.slackMax, capacities: value.capacities, fixStartCumulToZero: value.fixStartCumulToZero, name: value.name };
    }
    case "addDependentDimension": {
      let value = input.operation.value;
      return {
        type: "addDependentDimension",
        ...value.transitMatrices.some((item) => item.unary) ? { unaryTransits: value.transitMatrices.map((item) => item.unary) } : {},
        transitMatrices: value.transitMatrices.map((item) => new BigInt64Array(item.values)),
        dependentMatrices: value.dependentMatrices.map((matrix) => ({
          domainStart: matrix.domainStart,
          domainEnd: matrix.domainEnd,
          functions: matrix.functions.map((fn) => ({ x: fn.x, y: fn.y }))
        })),
        baseDimension: value.baseDimension,
        slackMax: value.slackMax,
        capacities: value.capacities,
        fixStartCumulToZero: value.fixStartCumulToZero,
        name: value.name
      };
    }
    case "addConstantDimension": {
      let value = input.operation.value;
      return { type: "addConstantDimension", value: value.value, capacity: value.capacity, ...value.slackMax === void 0 ? {} : { slackMax: value.slackMax }, fixStartCumulToZero: value.fixStartCumulToZero, name: value.name };
    }
    case "addVectorDimension": {
      let value = input.operation.value;
      return { type: "addVectorDimension", values: value.values, capacity: value.capacity, fixStartCumulToZero: value.fixStartCumulToZero, name: value.name };
    }
    case "addMatrixDimension": {
      let value = input.operation.value;
      return { type: "addMatrixDimension", matrix: decodeMatrix(value.matrix?.values ?? [], value.matrix?.dimension ?? 0), capacity: value.capacity, fixStartCumulToZero: value.fixStartCumulToZero, name: value.name };
    }
    case "addSoftSameVehicleConstraint": {
      let value = input.operation.value;
      return { type: "addSoftSameVehicleConstraint", indices: indices(value.indices, "soft same-vehicle indices"), cost: value.cost };
    }
    case "setPickupDeliveryPolicy": {
      let value = input.operation.value;
      return { type: "setPickupDeliveryPolicy", policy: toIndex(value.policy, "pickup/delivery policy", 2), vehicle: toIndex(value.vehicle, "pickup/delivery vehicle", 2147483647) };
    }
    case "addDisjunction": {
      let value = input.operation.value;
      return {
        type: "addDisjunction",
        indices: indices(value.indices, "disjunction indices"),
        penalty: value.penalty,
        ...value.maxCardinality === void 0 ? {} : { maxCardinality: value.maxCardinality },
        ...value.penaltyCostBehavior === void 0 ? {} : { penaltyCostBehavior: toIndex(value.penaltyCostBehavior, "disjunction penalty behavior", 1) }
      };
    }
    case "addPickupAndDeliverySets": {
      let value = input.operation.value;
      return { type: "addPickupAndDeliverySets", pickupDisjunction: value.pickupDisjunction, deliveryDisjunction: value.deliveryDisjunction };
    }
    case "setPickupToDeliveryLimits": {
      let value = input.operation.value;
      return { type: "setPickupToDeliveryLimits", dimensionName: value.dimensionName, pairIndex: value.pairIndex, limits: value.limits };
    }
    case "addPickupAndDelivery": {
      let value = input.operation.value;
      return { type: "addPickupAndDelivery", pickup: toIndex(value.pickup, "pickup index"), delivery: toIndex(value.delivery, "delivery index") };
    }
    case "addVehicleEqualityConstraint": {
      let value = input.operation.value;
      return { type: "addVehicleEqualityConstraint", left: toIndex(value.left, "left index"), right: toIndex(value.right, "right index") };
    }
    case "addCumulLessOrEqualConstraint": {
      let value = input.operation.value;
      return { type: "addCumulLessOrEqualConstraint", dimensionName: value.dimensionName, left: toIndex(value.left, "left index"), right: toIndex(value.right, "right index") };
    }
    case "setSoftSpanUpperBound": {
      let value = input.operation.value;
      return { type: "setSoftSpanUpperBound", dimensionName: value.dimensionName, bound: value.bound, cost: value.cost, vehicle: value.vehicle };
    }
    case "setQuadraticCostSoftSpanUpperBound": {
      let value = input.operation.value;
      return { type: "setQuadraticCostSoftSpanUpperBound", dimensionName: value.dimensionName, bound: value.bound, cost: value.cost, vehicle: value.vehicle };
    }
    default:
      throw new Error("Routing request contains an empty model operation.");
  }
}
function bridgeAssignment(snapshot) {
  return snapshot && create(RoutingAssignmentSnapshotSchema, {
    ...snapshot,
    variables: snapshot.variables.map((value) => ({ ...value, variable: bridgeVariable(value.variable) }))
  });
}
function decodeBreakAssignment(value) {
  return {
    index: value.index,
    performedMin: value.performedMin,
    performedMax: value.performedMax,
    startMin: value.startMin,
    startMax: value.startMax,
    endMin: value.endMin,
    endMax: value.endMax
  };
}
function decodeAssignment(snapshot) {
  return snapshot && {
    ...snapshot.objectiveValue === void 0 ? {} : { objectiveValue: snapshot.objectiveValue },
    ...snapshot.objectiveMin === void 0 ? {} : { objectiveMin: snapshot.objectiveMin },
    ...snapshot.objectiveMax === void 0 ? {} : { objectiveMax: snapshot.objectiveMax },
    intervals: snapshot.intervals.map(decodeBreakAssignment),
    variables: snapshot.variables.map((value) => ({ min: value.min, max: value.max, variable: decodeVariable(value.variable) }))
  };
}
function encodeOperation(operation) {
  return toBinary(RoutingBridgeRequestSchema, bridgeRequest(operation.request, operation.interruptible));
}
function bridgeRequest(request, interruptible = !1) {
  return create(RoutingBridgeRequestSchema, {
    validateSearchParameters: request.validateSearchParameters,
    assignmentTransfer: request.assignmentTransfer,
    secondaryModel: request.secondaryModel && bridgeRequest(request.secondaryModel),
    routeLocks: request.routeLocks && create(RoutingRouteLocksSchema, {
      closeRoutes: request.routeLocks.closeRoutes,
      routes: request.routeLocks.routes.map((indices2) => ({ indices: bridgeIndices(indices2, "lock indices") }))
    }),
    inspectPreAssignment: request.inspectPreAssignment,
    firstSolutionHint: bridgeAssignment(request.firstSolutionHint),
    resourceInspectionGroup: request.resourceInspectionGroup,
    inspectActivityGroups: request.inspectActivityGroups,
    arcCostQueries: request.arcCostQueries,
    domainQueries: request.domainQueries?.map((query) => create(RoutingDomainQuerySchema, {
      variable: bridgeVariable(query.variable),
      containsValue: query.containsValue,
      softLowerBound: query.softLowerBound
    })),
    solutionEvents: request.solutionEvents ?? !1,
    trackUncheckedNeighbors: request.trackUncheckedNeighbors ?? !1,
    numLocations: request.numLocations,
    numVehicles: request.numVehicles,
    starts: request.starts,
    ends: request.ends,
    searchParametersProto: request.searchParametersProto,
    searchParameterFields: request.searchParameterFields ?? [],
    modelParametersProto: request.modelParametersProto,
    modelParameterFields: request.modelParameterFields ?? [],
    transitMatrix: bridgeMatrix(request.transitMatrix, request.transitMatrixDimension),
    operations: request.operations.map((item) => encodeModelOperation(item, request.transitMatrixDimension)),
    resourceGroups: request.resourceGroups?.map((group) => create(RoutingResourceGroupSchema, group)),
    dimensionNames: request.dimensionNames,
    initialAssignment: request.initialAssignment ? create(RoutingInitialAssignmentSchema, {
      routes: request.initialAssignment.routes.map((indices2) => create(RoutingRouteSchema, {
        indices: bridgeIndices(indices2, "route indices")
      })),
      ignoreInactiveIndices: request.initialAssignment.ignoreInactiveIndices,
      snapshot: bridgeAssignment(request.initialAssignment.snapshot)
    }) : void 0,
    interruptible,
    readAssignmentOnly: request.readAssignmentOnly,
    assignmentAction: request.assignmentAction,
    candidateAssignments: request.candidateAssignments?.map((value) => bridgeAssignment(value)),
    packingDurationSeconds: request.packingDurationSeconds,
    checkSolutionInCp: request.checkSolutionInCp ?? !0,
    inspectCumulOptimizers: request.inspectCumulOptimizers ?? !1,
    callAtSolutionMonitors: request.callAtSolutionMonitors ?? !1,
    dimensionQuery: request.dimensionQuery && create(RoutingDimensionQuerySchema, request.dimensionQuery),
    routeCostQuery: request.routeCostQuery && create(RoutingRouteSchema, { indices: bridgeIndices(request.routeCostQuery, "route cost indices") }),
    modelQuery: request.modelQuery && create(RoutingModelQuerySchema, request.modelQuery),
    searchEntryEvents: request.searchEntryEvents ?? !1,
    pickupDeliveryInspectionIndex: request.pickupDeliveryInspectionIndex,
    breakInspection: request.breakInspection && create(RoutingBreakInspectionRequestSchema, request.breakInspection)
  });
}
function decodeOperation(payload) {
  return decodeBridgeRequest(fromBinary(RoutingBridgeRequestSchema, payload));
}
function decodeBridgeRequest(request) {
  if (!request.transitMatrix && !request.validateSearchParameters) throw new Error("Routing request has no transit matrix.");
  return {
    type: "solve",
    interruptible: request.interruptible,
    request: {
      ...request.validateSearchParameters ? { validateSearchParameters: !0 } : {},
      ...request.assignmentTransfer ? { assignmentTransfer: {
        nextValues: [...request.assignmentTransfer.nextValues],
        vehicleValues: [...request.assignmentTransfer.vehicleValues]
      } } : {},
      ...request.secondaryModel ? { secondaryModel: decodeBridgeRequest(request.secondaryModel).request } : {},
      ...request.routeLocks ? { routeLocks: {
        closeRoutes: request.routeLocks.closeRoutes,
        routes: request.routeLocks.routes.map((route) => indices(route.indices, "lock indices"))
      } } : {},
      ...request.inspectPreAssignment ? { inspectPreAssignment: !0 } : {},
      ...request.firstSolutionHint ? { firstSolutionHint: decodeAssignment(request.firstSolutionHint) } : {},
      ...request.resourceInspectionGroup === void 0 ? {} : { resourceInspectionGroup: request.resourceInspectionGroup },
      ...request.inspectActivityGroups ? { inspectActivityGroups: !0 } : {},
      ...request.arcCostQueries.length ? { arcCostQueries: request.arcCostQueries } : {},
      ...request.domainQueries.length ? { domainQueries: request.domainQueries.map((query) => ({
        variable: decodeVariable(query.variable),
        ...query.containsValue === void 0 ? {} : { containsValue: query.containsValue },
        ...query.softLowerBound === void 0 ? {} : { softLowerBound: query.softLowerBound }
      })) } : {},
      readAssignmentOnly: request.readAssignmentOnly,
      solutionEvents: request.solutionEvents,
      trackUncheckedNeighbors: request.trackUncheckedNeighbors,
      numLocations: request.numLocations,
      numVehicles: request.numVehicles,
      starts: request.starts,
      ends: request.ends,
      searchParametersProto: request.searchParametersProto,
      searchParameterFields: request.searchParameterFields,
      modelParametersProto: request.modelParameterFields.length > 0 || request.modelParametersProto.length > 0 ? request.modelParametersProto : void 0,
      modelParameterFields: request.modelParameterFields,
      transitMatrix: new BigInt64Array(request.transitMatrix?.values ?? []),
      transitMatrixDimension: request.transitMatrix?.dimension ?? 0,
      operations: request.operations.map(decodeModelOperation),
      ...request.resourceGroups.length ? { resourceGroups: request.resourceGroups.map((group) => ({
        resources: group.resources.map((resource) => ({ dimensionName: resource.dimensionName, startDomain: resource.startDomain, endDomain: resource.endDomain })),
        requiredVehicles: group.requiredVehicles,
        allowedResources: group.allowedResources.map((value) => ({ vehicle: value.vehicle, resources: value.resources }))
      })) } : {},
      dimensionNames: request.dimensionNames,
      assignmentAction: request.assignmentAction,
      candidateAssignments: request.candidateAssignments.map((value) => decodeAssignment(value)),
      packingDurationSeconds: request.packingDurationSeconds,
      checkSolutionInCp: request.checkSolutionInCp,
      inspectCumulOptimizers: request.inspectCumulOptimizers,
      callAtSolutionMonitors: request.callAtSolutionMonitors,
      dimensionQuery: request.dimensionQuery && { dimensionName: request.dimensionQuery.dimensionName, kind: request.dimensionQuery.kind, index: request.dimensionQuery.index, otherIndex: request.dimensionQuery.otherIndex, vehicleOrClass: request.dimensionQuery.vehicleOrClass, lower: request.dimensionQuery.lower, upper: request.dimensionQuery.upper, pairIndex: request.dimensionQuery.pairIndex, pickupAlternativeIndex: request.dimensionQuery.pickupAlternativeIndex, deliveryAlternativeIndex: request.dimensionQuery.deliveryAlternativeIndex },
      ...request.routeCostQuery ? { routeCostQuery: indices(request.routeCostQuery.indices, "route cost indices") } : {},
      modelQuery: request.modelQuery && {
        kind: request.modelQuery.kind,
        index: request.modelQuery.index,
        otherIndex: request.modelQuery.otherIndex,
        vehicleOrClass: request.modelQuery.vehicleOrClass,
        defaultValue: request.modelQuery.defaultValue,
        predicateEvaluator: request.modelQuery.predicateEvaluator,
        thirdIndex: request.modelQuery.thirdIndex
      },
      searchEntryEvents: request.searchEntryEvents,
      pickupDeliveryInspectionIndex: request.pickupDeliveryInspectionIndex,
      breakInspection: request.breakInspection && { dimensionName: request.breakInspection.dimensionName, vehicle: request.breakInspection.vehicle },
      initialAssignment: request.initialAssignment ? {
        routes: request.initialAssignment.routes.map((route, routeIndex) => indices(route.indices, `route ${routeIndex} indices`)),
        ignoreInactiveIndices: request.initialAssignment.ignoreInactiveIndices,
        ...request.initialAssignment.snapshot ? { snapshot: decodeAssignment(request.initialAssignment.snapshot) } : {}
      } : void 0
    }
  };
}
function bridgeSolution(solution) {
  return {
    objectiveValue: solution.objectiveValue,
    nextValues: bridgeIndices(solution.nextValues, "next values"),
    vehicleValues: solution.vehicleValues,
    resourceAssignments: solution.resourceAssignments?.map((value) => create(RoutingResourceAssignmentSchema, value)),
    breakAssignments: solution.breakAssignments?.map((value) => create(RoutingBreakAssignmentSchema, value)),
    assignmentVariables: solution.assignmentVariables?.map((value) => create(RoutingAssignmentVariableSchema, { variable: bridgeVariable(value.variable), min: value.min, max: value.max })),
    starts: bridgeIndices(solution.starts, "starts"),
    ends: bridgeIndices(solution.ends, "ends"),
    dimensions: Object.entries(solution.dimensionCumulValues).map(([name, cumulValues]) => ({
      name,
      cumulValues,
      cumulMins: solution.dimensionCumulMins?.[name] ?? cumulValues,
      cumulMaxs: solution.dimensionCumulMaxs?.[name] ?? []
    }))
  };
}
function encodeResult(result) {
  let solution = result.solution;
  return toBinary(RoutingBridgeResponseSchema, create(RoutingBridgeResponseSchema, {
    searchParameterError: result.searchParameterError,
    assignmentSeed: bridgeAssignment(result.assignmentSeed),
    routeCost: result.routeCost === void 0 ? void 0 : create(RoutingRouteCostSchema, { cost: result.routeCost ?? void 0 }),
    locksApplied: result.locksApplied,
    preAssignment: result.preAssignment && create(RoutingPreAssignmentSchema, { nextValues: result.preAssignment }),
    status: result.status,
    collectedSolutions: result.collectedSolutions?.map((value) => create(RoutingSolutionSchema, bridgeSolution(value))),
    timeLimitReached: result.timeLimitReached,
    computedLowerBound: result.computedLowerBound,
    dimensionInspection: result.dimensionInspection && create(RoutingDimensionInspectionSchema, result.dimensionInspection),
    modelInspection: result.modelInspection && create(RoutingModelInspectionSchema, {
      ...result.modelInspection,
      groups: result.modelInspection.groups.map((indices2) => ({ indices: indices2 })),
      precedenceGroups: result.modelInspection.precedenceGroups.map((groups) => ({ groups: groups.map((indices2) => ({ indices: indices2 })) }))
    }),
    assignmentFeasible: result.assignmentFeasible,
    pickupDeliveryInspection: result.pickupDeliveryInspection && create(RoutingPickupDeliveryInspectionSchema, result.pickupDeliveryInspection),
    breakConfiguration: result.breakConfiguration && create(RoutingBreakConfigurationSchema, result.breakConfiguration),
    cumulOptimizers: result.cumulOptimizers && create(RoutingCumulOptimizersSchema, result.cumulOptimizers),
    objectiveLowerBound: result.objectiveLowerBound,
    searchStatistics: result.searchStatistics && create(RoutingSearchStatisticsSchema, {
      ...result.searchStatistics,
      numDecisionsInFirstSolution: result.searchStatistics.numDecisionsInFirstSolution ?? void 0,
      numRejectsInFirstSolution: result.searchStatistics.numRejectsInFirstSolution ?? void 0
    }),
    arcCosts: result.arcCosts,
    domainResults: result.domainResults?.map((result2) => create(RoutingDomainResultSchema, result2)),
    localSearchProfile: result.localSearchProfile,
    resourceInspection: result.resourceInspection ? create(RoutingResourceInspectionSchema, result.resourceInspection) : void 0,
    activityGroups: result.activityGroups ? create(RoutingActivityGroupsSchema, {
      groups: result.activityGroups.groups,
      members: result.activityGroups.members.map((indices2) => ({ indices: indices2 }))
    }) : void 0,
    automaticFirstSolutionStrategy: result.automaticFirstSolutionStrategy,
    ...solution ? { hasSolution: !0, ...bridgeSolution(solution) } : { hasSolution: !1 }
  }));
}
function decodeSolution(snapshot, status) {
  return {
    status,
    objectiveValue: snapshot.objectiveValue,
    ...snapshot.breakAssignments.length ? { breakAssignments: snapshot.breakAssignments.map(decodeBreakAssignment) } : {},
    ...snapshot.resourceAssignments.length ? { resourceAssignments: snapshot.resourceAssignments.map((value) => ({ mins: value.mins, maxs: value.maxs })) } : {},
    nextValues: indices(snapshot.nextValues, "next values"),
    ...snapshot.vehicleValues.length ? { vehicleValues: snapshot.vehicleValues } : {},
    starts: indices(snapshot.starts, "starts"),
    ends: indices(snapshot.ends, "ends"),
    ...snapshot.assignmentVariables.length ? { assignmentVariables: snapshot.assignmentVariables.map((value) => ({ variable: decodeVariable(value.variable), min: value.min, max: value.max })) } : {},
    dimensionCumulValues: Object.fromEntries(
      snapshot.dimensions.map((item) => [item.name, item.cumulValues])
    ),
    dimensionCumulMins: Object.fromEntries(snapshot.dimensions.map((item) => [item.name, item.cumulMins.length ? item.cumulMins : item.cumulValues])),
    dimensionCumulMaxs: Object.fromEntries(snapshot.dimensions.filter((item) => item.cumulMaxs.length > 0).map((item) => [item.name, item.cumulMaxs]))
  };
}
function decodeResult(payload) {
  let response = fromBinary(RoutingBridgeResponseSchema, payload);
  return {
    ...response.searchParameterError !== void 0 ? { searchParameterError: response.searchParameterError } : {},
    ...response.assignmentSeed ? { assignmentSeed: decodeAssignment(response.assignmentSeed) } : {},
    type: "solve",
    ...response.routeCost ? { routeCost: response.routeCost.cost ?? null } : {},
    ...response.collectedSolutions.length ? { collectedSolutions: response.collectedSolutions.map((value) => decodeSolution(value, response.status)) } : {},
    ...response.timeLimitReached === void 0 ? {} : { timeLimitReached: response.timeLimitReached },
    ...response.computedLowerBound === void 0 ? {} : { computedLowerBound: response.computedLowerBound },
    ...response.dimensionInspection ? { dimensionInspection: { value: response.dimensionInspection.value, intervals: response.dimensionInspection.intervals.map(({ start, end }) => ({ start, end })), hasPiecewiseLinearCost: response.dimensionInspection.hasPiecewiseLinearCost, nodePrecedences: response.dimensionInspection.nodePrecedences.map(({ first, second, offset, performedConstraint }) => ({ first, second, offset, performedConstraint })), costSegments: response.dimensionInspection.costSegments.map(({ pointX, pointY, slope, otherPointX }) => ({ pointX, pointY, slope, otherPointX })) } } : {},
    ...response.assignmentFeasible === void 0 ? {} : { assignmentFeasible: response.assignmentFeasible },
    ...response.pickupDeliveryInspection ? { pickupDeliveryInspection: {
      pickup: response.pickupDeliveryInspection.pickup && { pairIndex: response.pickupDeliveryInspection.pickup.pairIndex, alternativeIndex: response.pickupDeliveryInspection.pickup.alternativeIndex },
      delivery: response.pickupDeliveryInspection.delivery && { pairIndex: response.pickupDeliveryInspection.delivery.pairIndex, alternativeIndex: response.pickupDeliveryInspection.delivery.alternativeIndex },
      isPickup: response.pickupDeliveryInspection.isPickup,
      isDelivery: response.pickupDeliveryInspection.isDelivery
    } } : {},
    ...response.breakConfiguration ? { breakConfiguration: {
      hasBreakConstraints: response.breakConfiguration.hasBreakConstraints,
      intervals: response.breakConfiguration.intervals,
      distanceDuration: response.breakConfiguration.distanceDuration.map(({ distance, duration }) => ({ distance, duration })),
      preTravelEvaluator: response.breakConfiguration.preTravelEvaluator,
      postTravelEvaluator: response.breakConfiguration.postTravelEvaluator
    } } : {},
    ...response.cumulOptimizers ? { cumulOptimizers: { globalDimensions: response.cumulOptimizers.globalDimensions, localDimensions: response.cumulOptimizers.localDimensions } } : {},
    ...response.modelInspection ? { modelInspection: {
      value: response.modelInspection.value,
      dimensionIndices: response.modelInspection.dimensionIndices,
      indices: response.modelInspection.indices,
      groups: response.modelInspection.groups.map((group) => [...group.indices]),
      precedenceGroups: response.modelInspection.precedenceGroups.map((groups) => groups.groups.map((group) => [...group.indices]))
    } } : {},
    ...response.objectiveLowerBound === void 0 ? {} : { objectiveLowerBound: response.objectiveLowerBound },
    ...response.searchStatistics ? { searchStatistics: {
      numCpSatCallsInLpScheduling: response.searchStatistics.numCpSatCallsInLpScheduling,
      numGlopCallsInLpScheduling: response.searchStatistics.numGlopCallsInLpScheduling,
      numMinCostFlowCalls: response.searchStatistics.numMinCostFlowCalls,
      numCpSatCallsInRouting: response.searchStatistics.numCpSatCallsInRouting,
      numGeneralizedCpSatCallsInRouting: response.searchStatistics.numGeneralizedCpSatCallsInRouting,
      numDecisionsInFirstSolution: response.searchStatistics.numDecisionsInFirstSolution ?? null,
      numRejectsInFirstSolution: response.searchStatistics.numRejectsInFirstSolution ?? null
    } } : {},
    ...response.locksApplied === void 0 ? {} : { locksApplied: response.locksApplied },
    ...response.preAssignment ? { preAssignment: response.preAssignment.nextValues } : {},
    ...response.activityGroups ? { activityGroups: {
      groups: response.activityGroups.groups,
      members: response.activityGroups.members.map((group) => group.indices)
    } } : {},
    ...response.resourceInspection ? { resourceInspection: {
      affectedDimensions: response.resourceInspection.affectedDimensions,
      resources: response.resourceInspection.resources.map((resource) => ({ classIndex: resource.classIndex, dimensionAttributes: resource.dimensionAttributes.map((attribute) => ({
        dimensionName: attribute.dimensionName,
        startDomain: attribute.startDomain,
        endDomain: attribute.endDomain
      })) })),
      classes: response.resourceInspection.classes.map((resourceClass) => ({ resourceIndices: resourceClass.resourceIndices, dimensionAttributes: resourceClass.dimensionAttributes.map((attribute) => ({
        dimensionName: attribute.dimensionName,
        startDomain: attribute.startDomain,
        endDomain: attribute.endDomain
      })) }))
    } } : {},
    ...response.automaticFirstSolutionStrategy === void 0 ? {} : { automaticFirstSolutionStrategy: response.automaticFirstSolutionStrategy },
    ...response.arcCosts.length ? { arcCosts: response.arcCosts } : {},
    ...response.domainResults.length ? { domainResults: response.domainResults.map((result) => ({ min: result.min, max: result.max, size: result.size, bound: result.bound, ...result.contains === void 0 ? {} : { contains: result.contains }, ...result.softBound === void 0 ? {} : { softBound: result.softBound } })) } : {},
    localSearchProfile: response.localSearchProfile,
    status: response.status,
    solution: response.hasSolution ? decodeSolution(response, response.status) : null
  };
}
var routingProtocol = {
  solver: "routing",
  label: "Routing",
  encodeRequest: encodeOperation,
  decodeRequest: decodeOperation,
  encodeResult,
  decodeResult,
  encodeEvent: (event) => toBinary(RoutingBridgeResponseSchema, create(RoutingBridgeResponseSchema, {
    ...event.type === "searchEntered" ? { searchEntered: !0 } : { solveEvent: create(RoutingSolveEventSchema, {
      objectiveValue: event.objectiveValue,
      solutionCount: event.solutionCount,
      unchecked: event.unchecked
    }) }
  })),
  decodeEvent: (payload) => {
    let response = fromBinary(RoutingBridgeResponseSchema, payload);
    if (response.searchEntered) return { type: "searchEntered" };
    let event = response.solveEvent;
    return event ? {
      type: "solution",
      objectiveValue: event.objectiveValue,
      solutionCount: event.solutionCount,
      unchecked: event.unchecked
    } : null;
  }
};

// lib/routing/native_runtime.ts
async function closeModelWithParameters(module, handle, message) {
  let pointer = allocateWasmBytes(module, message.searchParametersProto, 1);
  try {
    if (await withWasmCString(module, (message.searchParameterFields ?? []).join(","), (paths) => ccallNumber(module, "routing_close_model_proto", Array(4).fill("number"), [handle, pointer, message.searchParametersProto.length, paths])) !== 1) throw new Error(`Routing search parameters: ${module.ccall("routing_last_search_parameter_error", "string", [], [])}`);
  } finally {
    module._free(pointer);
  }
}
async function loadAssignment(module, handle, snapshot) {
  let range = snapshot.objectiveMin !== void 0;
  if (range !== (snapshot.objectiveMax !== void 0) || range && snapshot.objectiveValue !== void 0)
    throw new Error("Invalid Routing assignment objective snapshot.");
  let minimum = snapshot.objectiveMin ?? snapshot.objectiveValue ?? 0n, maximum = snapshot.objectiveMax ?? snapshot.objectiveValue ?? 0n;
  if (await ccallNumber(
    module,
    "routing_input_assignment_create",
    ["number", "number", "bigint", "bigint"],
    [handle, Number(range || snapshot.objectiveValue !== void 0), minimum, maximum]
  ) !== 1)
    throw new Error("Failed to create native Routing assignment.");
  for (let { variable, min, max } of snapshot.variables)
    if (await withWasmCString(module, variable.dimensionName ?? "", (name) => ccallNumber(
      module,
      "routing_input_assignment_variable",
      ["number", "number", "number", "bigint", "number", "bigint", "bigint"],
      [handle, variable.kind, name, BigInt(variable.index), variable.resourceGroup ?? 0, min, max]
    )) !== 1) throw new Error("Invalid Routing assignment variable snapshot.");
  for (let interval of snapshot.intervals) {
    let bounds = copyInt64Array(module, [
      interval.performedMin,
      interval.performedMax,
      interval.startMin ?? 0n,
      interval.startMax ?? 0n,
      interval.endMin ?? 0n,
      interval.endMax ?? 0n
    ]);
    try {
      if (await ccallNumber(module, "routing_input_assignment_interval", Array(3).fill("number"), [handle, interval.index, bounds.ptr]) !== 1)
        throw new Error("Invalid Routing interval snapshot.");
    } finally {
      module._free(bounds.ptr);
    }
  }
}
function copyInt32Array(module, values) {
  let array = new Int32Array(values);
  return allocateWasmBytes(module, new Uint8Array(array.buffer), 4);
}
function copyInt64Array(module, values) {
  let array = values instanceof BigInt64Array ? values : BigInt64Array.from(values, (value) => toInt64(value));
  return { ptr: allocateWasmBytes(module, new Uint8Array(array.buffer, array.byteOffset, array.byteLength), 8), length: array.length };
}
async function ccallNumber(module, name, argTypes, args) {
  return await module.ccall(name, "number", argTypes, args, { async: !0 });
}
async function ccallBigInt(module, name, argTypes, args) {
  return await module.ccall(name, "bigint", argTypes, args, { async: !0 });
}
async function ccallVoid(module, name, argTypes, args) {
  await module.ccall(name, void 0, argTypes, args, { async: !0 });
}
async function registerTransitMatrix(module, modelHandle, matrix, dimension, unary = !1) {
  let { ptr, length } = copyInt64Array(module, matrix);
  try {
    let evaluatorIndex = await ccallNumber(
      module,
      "routing_register_matrix_transit_callback",
      Array(5).fill("number"),
      [modelHandle, ptr, length, dimension, unary ? 1 : 0]
    );
    if (evaluatorIndex < 0)
      throw new Error("Routing executor failed to register transit matrix.");
    return evaluatorIndex;
  } finally {
    module._free(ptr);
  }
}
async function registerStateDependentMatrix(module, model, matrix) {
  let offsets = [0], x = [], y = [];
  for (let fn of matrix.functions) {
    if (fn.x.length !== fn.y.length) throw new RangeError("Routing transit x/y anchors must have matching lengths.");
    for (let value of fn.x) x.push(value);
    for (let value of fn.y) y.push(value);
    offsets.push(x.length);
  }
  if (x.length > 2147483647) throw new RangeError("Routing transit anchors exceed the native array size.");
  let pointers = [];
  try {
    let offsetPtr = copyInt32Array(module, offsets);
    pointers.push(offsetPtr);
    let xs = copyInt64Array(module, x);
    pointers.push(xs.ptr);
    let ys = copyInt64Array(module, y);
    pointers.push(ys.ptr);
    let evaluator = await ccallNumber(
      module,
      "routing_register_state_dependent_transit_matrix",
      ["number", "bigint", "bigint", "number", "number", "number", "number", "number"],
      [model, matrix.domainStart, matrix.domainEnd, offsetPtr, offsets.length, xs.ptr, ys.ptr, x.length]
    );
    if (evaluator < 0) throw new Error("Invalid Routing state-dependent domain, matrix or anchors.");
    return evaluator;
  } finally {
    for (let pointer of pointers) module._free(pointer);
  }
}
async function createLinearExpression(module, model, expression) {
  let pointers = [];
  try {
    let resourceGroups = copyInt32Array(module, expression.terms.map((term) => term.variable.resourceGroup ?? 0));
    pointers.push(resourceGroups);
    let kinds = copyInt32Array(module, expression.terms.map((term) => term.variable.kind));
    pointers.push(kinds);
    let indices2 = copyInt64Array(module, expression.terms.map((term) => BigInt(term.variable.index)));
    pointers.push(indices2.ptr);
    let coefficients = copyInt64Array(module, expression.terms.map((term) => term.coefficient));
    pointers.push(coefficients.ptr);
    let names = expression.terms.map((term) => {
      let bytes = new TextEncoder().encode(`${term.variable.dimensionName}\0`), pointer = allocateWasmBytes(module, bytes);
      return pointers.push(pointer), pointer;
    }), namesPtr = copyInt32Array(module, names);
    pointers.push(namesPtr);
    let id = await ccallNumber(
      module,
      "routing_create_linear_expression",
      ["number", "number", "number", "number", "number", "number", "bigint", "number"],
      [model, kinds, indices2.ptr, coefficients.ptr, namesPtr, expression.terms.length, expression.offset, resourceGroups]
    );
    if (!id) throw new Error("Routing expression has an invalid variable reference.");
    return id;
  } finally {
    for (let pointer of pointers) module._free(pointer);
  }
}
async function createBooleanExpression(module, model, expression) {
  let left = 0, right = 0, comparison = 0, value = 0, kinds = { constant: 1, variable: 2, comparison: 3, and: 4, or: 5, not: 6 };
  expression.kind === "constant" ? value = expression.value ? 1 : 0 : expression.kind === "variable" ? left = await createLinearExpression(module, model, { terms: [{ variable: expression.variable, coefficient: 1n }], offset: 0n }) : expression.kind === "comparison" && (left = await createLinearExpression(module, model, expression.comparison.left), right = await createLinearExpression(module, model, expression.comparison.right), comparison = expression.comparison.comparison);
  let children = [];
  if ("operands" in expression) for (let operand of expression.operands) children.push(await createBooleanExpression(module, model, operand));
  let pointer = copyInt32Array(module, children);
  try {
    let id = await ccallNumber(
      module,
      "routing_create_boolean_expression",
      Array(8).fill("number"),
      [model, kinds[expression.kind], value, comparison, left, right, pointer, children.length]
    );
    if (!id) throw new Error("Invalid native Routing Boolean expression.");
    return id;
  } finally {
    module._free(pointer);
  }
}
async function solveWithSearchParameters(module, modelHandle, message, fromAssignment, interruptible) {
  let bytes = message.searchParametersProto, pointer = allocateWasmBytes(module, bytes, 1);
  try {
    let result = await withWasmCString(module, (message.searchParameterFields ?? []).join(","), async (fieldPaths) => ccallNumber(
      module,
      "routing_solve_with_parameters_proto",
      ["number", "number", "number", "number", "number", "number"],
      [modelHandle, pointer, bytes.length, fieldPaths, fromAssignment ? 1 : 0, interruptible ? 1 : 0]
    ));
    if (result < 0) {
      let error = await module.ccall("routing_last_search_parameter_error", "string", [], []);
      throw new Error(`Routing search parameters: ${error}`);
    }
    return result;
  } finally {
    module._free(pointer);
  }
}
async function deleteRoutingModel(module, state2) {
  try {
    state2.modelHandle && await ccallVoid(module, "routing_delete_model", ["number"], [state2.modelHandle]);
  } finally {
    state2.managerHandle && await ccallVoid(module, "routing_delete_index_manager", ["number"], [state2.managerHandle]);
  }
}
async function createRoutingModel(module, message, callbackId = 0) {
  let managerHandle = 0, modelHandle = 0, startsPtr = 0, endsPtr = 0;
  if (message.readAssignmentOnly && !message.initialAssignment) throw new Error("Routing assignment validation requires routes.");
  try {
    if (startsPtr = copyInt32Array(module, message.starts), endsPtr = copyInt32Array(module, message.ends), managerHandle = await ccallNumber(
      module,
      "routing_create_index_manager_starts_ends",
      ["number", "number", "number", "number"],
      [message.numLocations, message.numVehicles, startsPtr, endsPtr]
    ), message.modelParametersProto !== void 0) {
      let bytes = message.modelParametersProto, pointer = allocateWasmBytes(module, bytes, 1);
      try {
        modelHandle = await withWasmCString(module, (message.modelParameterFields ?? []).join(","), (paths) => ccallNumber(
          module,
          "routing_create_model_with_parameters",
          ["number", "number", "number", "number"],
          [managerHandle, pointer, bytes.length, paths]
        ));
      } finally {
        module._free(pointer);
      }
    } else modelHandle = await ccallNumber(module, "routing_create_model", ["number"], [managerHandle]);
    if (callbackId && message.searchEntryEvents && module.ccall("routing_add_enter_search_callback", void 0, ["number", "number"], [modelHandle, callbackId]), callbackId && message.solutionEvents && module.ccall(
      "routing_add_solution_callback",
      void 0,
      ["number", "number", "number"],
      [modelHandle, callbackId, message.trackUncheckedNeighbors ? 1 : 0]
    ), !modelHandle) throw new Error(`Routing model parameters: ${module.ccall("routing_last_search_parameter_error", "string", [], [])}`);
    let evaluatorIndex = await registerTransitMatrix(module, modelHandle, message.transitMatrix, message.transitMatrixDimension);
    await ccallNumber(
      module,
      "routing_set_arc_cost_evaluator_of_all_vehicles",
      ["number", "number"],
      [modelHandle, evaluatorIndex]
    );
    for (let group = 0; group < (message.resourceGroups?.length ?? 0); ++group)
      if (await ccallNumber(module, "routing_add_resource_group", ["number"], [modelHandle]) !== group) throw new Error("Failed to create Routing resource group.");
    let breakCount = 0, travelHandles = /* @__PURE__ */ new Map();
    for (let operation of message.operations)
      if (operation.type === "setPathEnergyCosts") {
        if (!await withWasmCString(module, operation.force, (force) => withWasmCString(module, operation.distance, (distance) => ccallNumber(
          module,
          "routing_set_path_energy_costs",
          ["number", "number", "number", "number", "bigint", "bigint", "bigint"],
          [modelHandle, force, distance, operation.vehicle, operation.threshold, operation.costBelow, operation.costAbove]
        )))) throw new Error("Invalid Routing path-energy dimensions, vehicle or costs.");
      } else if (operation.type === "addSameActivityGroup") {
        let indices2 = copyInt32Array(module, operation.indices);
        try {
          if (!await ccallNumber(module, "routing_add_same_activity_group", Array(3).fill("number"), [modelHandle, indices2, operation.indices.length]))
            throw new Error("Invalid Routing same-activity index.");
        } finally {
          module._free(indices2);
        }
      } else if (operation.type === "addBreakInterval") {
        let index = await withWasmCString(module, operation.name, (name) => ccallNumber(
          module,
          "routing_add_break_interval",
          ["number", "bigint", "bigint", "bigint", "number", "number"],
          [modelHandle, operation.startMin, operation.startMax, operation.duration, operation.optional ? 1 : 0, name]
        ));
        if (index !== operation.index || index !== breakCount++) throw new Error("Failed to create Routing break interval.");
      } else if (operation.type === "setBreakIntervals") {
        let preTravel = operation.preTravel ? await registerTransitMatrix(module, modelHandle, BigInt64Array.from(operation.preTravel), message.transitMatrixDimension) : -1, postTravel = operation.postTravel ? await registerTransitMatrix(module, modelHandle, BigInt64Array.from(operation.postTravel), message.transitMatrixDimension) : -1;
        preTravel >= 0 && operation.preTravelHandle !== void 0 && travelHandles.set(preTravel, operation.preTravelHandle), postTravel >= 0 && operation.postTravelHandle !== void 0 && travelHandles.set(postTravel, operation.postTravelHandle);
        let intervals = copyInt32Array(module, operation.intervals);
        try {
          if (!await withWasmCString(module, operation.dimensionName, (name) => ccallNumber(
            module,
            "routing_set_break_intervals",
            ["number", "number", "number", "number", "number", "number", "number"],
            [modelHandle, name, operation.vehicle, intervals, operation.intervals.length, preTravel, postTravel]
          ))) throw new Error(module.ccall("routing_last_break_error", "string", [], []) || "Invalid Routing break intervals.");
        } finally {
          module._free(intervals);
        }
      } else if (operation.type === "setBreakDistanceDuration") {
        if (!await withWasmCString(module, operation.dimensionName, (name) => ccallNumber(
          module,
          "routing_set_break_distance_duration",
          ["number", "number", "number", "bigint", "bigint"],
          [modelHandle, name, operation.vehicle, operation.distance, operation.duration]
        ))) throw new Error(module.ccall("routing_last_break_error", "string", [], []) || "Invalid Routing break distance/duration.");
      } else if (operation.type === "addIntegerExpression") {
        let operands = [];
        for (let operand of operation.operands) operands.push(await createLinearExpression(module, modelHandle, operand));
        let pointer = copyInt32Array(module, operands);
        try {
          let expression = await ccallNumber(module, "routing_create_integer_expression", Array(4).fill("number"), [modelHandle, operation.kind, pointer, operands.length]);
          if (!expression || await ccallNumber(module, "routing_register_integer_variable", Array(3).fill("number"), [modelHandle, operation.index, expression]) !== 1)
            throw new Error("Invalid native Routing integer expression kind, arity or operands.");
        } finally {
          module._free(pointer);
        }
      } else if (operation.type === "addBooleanVariable" || operation.type === "addBooleanConstraint") {
        let expression = await createBooleanExpression(module, modelHandle, operation.expression);
        if ((operation.type === "addBooleanVariable" ? await ccallNumber(module, "routing_register_boolean_variable", ["number", "number", "number"], [modelHandle, operation.index, expression]) : await ccallNumber(module, "routing_add_boolean_constraint", ["number", "number"], [modelHandle, expression])) !== 1) throw new Error("Invalid native Routing Boolean variable or constraint.");
      } else if (operation.type === "setMaximumActiveVehicles") {
        if (await ccallNumber(
          module,
          "routing_set_maximum_active_vehicles",
          ["number", "number"],
          [modelHandle, toIndex(operation.maximum, "Routing maximum active vehicles", 2147483647)]
        ) !== 1) throw new Error("Routing failed to set the active vehicle limit.");
      } else if (operation.type === "setFixedVehicleCost") {
        if (await ccallNumber(
          module,
          "routing_set_fixed_vehicle_cost",
          ["number", "number", "bigint"],
          [modelHandle, toIndex(operation.vehicle, "Routing fixed-cost vehicle", message.numVehicles - 1), toInt64(operation.cost)]
        ) !== 1) throw new Error("Routing failed to set a fixed vehicle cost.");
      } else if (operation.type === "setAmortizedVehicleCosts") {
        if (await ccallNumber(
          module,
          "routing_set_amortized_vehicle_costs",
          ["number", "number", "bigint", "bigint"],
          [modelHandle, toIndex(operation.vehicle, "Routing amortized-cost vehicle", message.numVehicles - 1), toInt64(operation.linear), toInt64(operation.quadratic)]
        ) !== 1) throw new Error("Routing failed to set amortized vehicle costs.");
      } else if (operation.type === "setVehicleUsedWhenEmpty") {
        if (typeof operation.isUsed != "boolean") throw new TypeError("Routing empty-route usage must be a boolean.");
        if (await ccallNumber(
          module,
          "routing_set_vehicle_used_when_empty",
          ["number", "number", "number"],
          [modelHandle, toIndex(operation.vehicle, "Routing empty-route vehicle", message.numVehicles - 1), Number(operation.isUsed)]
        ) !== 1) throw new Error("Routing failed to set empty-route usage.");
      } else if (operation.type === "addForbiddenIntervals") {
        let data = copyInt64Array(module, operation.intervals.flatMap((interval) => [interval.start, interval.end]));
        try {
          if (await withWasmCString(module, operation.dimensionName, (name) => ccallNumber(
            module,
            "routing_add_forbidden_intervals",
            ["number", "number", "bigint", "number", "number"],
            [modelHandle, name, operation.index, data.ptr, operation.intervals.length]
          )) !== 1) throw new Error(`Routing forbidden intervals: ${module.ccall("routing_last_search_parameter_error", "string", [], [])}`);
        } finally {
          module._free(data.ptr);
        }
      } else if (operation.type === "setPiecewiseCost") {
        let data = copyInt64Array(module, operation.segments.flatMap((value) => [value.pointX, value.pointY, value.slope, value.otherPointX]));
        try {
          if (await withWasmCString(module, operation.dimensionName, (name) => ccallNumber(
            module,
            "routing_set_piecewise_cost",
            ["number", "number", "bigint", "number", "number"],
            [modelHandle, name, operation.index, data.ptr, operation.segments.length]
          )) !== 1) throw new Error(`Routing piecewise cost: ${module.ccall("routing_last_search_parameter_error", "string", [], [])}`);
        } finally {
          module._free(data.ptr);
        }
      } else if (operation.type === "ignoreDisjunctionsAlreadyForcedToZero") {
        if (await ccallNumber(module, "routing_ignore_disjunctions_already_forced_to_zero", ["number"], [modelHandle]) !== 1)
          throw new Error("Failed to ignore Routing disjunctions already forced to zero.");
      } else if (operation.type === "setTabuVars") {
        let pointers = [];
        try {
          let variables = operation.variables ?? [], kinds = copyInt32Array(module, variables.map((variable) => variable.kind));
          pointers.push(kinds);
          let indices2 = copyInt64Array(module, variables.map((variable) => BigInt(variable.index)));
          pointers.push(indices2.ptr);
          let groups = copyInt32Array(module, variables.map((variable) => variable.resourceGroup ?? 0));
          pointers.push(groups);
          let names = variables.map((variable) => {
            let pointer = allocateWasmBytes(module, new TextEncoder().encode(`${variable.dimensionName}\0`));
            return pointers.push(pointer), pointer;
          }), namesPtr = copyInt32Array(module, names);
          if (pointers.push(namesPtr), await ccallNumber(
            module,
            "routing_set_tabu_vars",
            Array(6).fill("number"),
            [modelHandle, kinds, indices2.ptr, namesPtr, groups, operation.variables === null ? -1 : variables.length]
          ) !== 1)
            throw new Error(String(module.ccall("routing_last_search_parameter_error", "string", [], [])));
        } finally {
          for (let pointer of pointers) module._free(pointer);
        }
      } else if (operation.type === "setSweepArranger" || operation.type === "addOrderedActivityGroup") {
        let values = operation.type === "setSweepArranger" ? operation.points.flatMap(({ x, y }) => [x, y]) : operation.disjunctions, data = copyInt32Array(module, values);
        try {
          let name = operation.type === "setSweepArranger" ? "routing_set_sweep_arranger" : "routing_add_ordered_activity_group";
          if (await ccallNumber(module, name, ["number", "number", "number"], [modelHandle, data, operation.type === "setSweepArranger" ? operation.points.length : values.length]) !== 1)
            throw new Error(String(module.ccall("routing_last_search_parameter_error", "string", [], [])));
        } finally {
          module._free(data);
        }
      } else if (operation.type === "addRouteConstraint") {
        if (await ccallNumber(
          module,
          "routing_add_route_constraint",
          Array(4).fill("number"),
          [modelHandle, operation.evaluator, callbackId, Number(operation.costsAreHomogeneousAcrossVehicles)]
        ) !== 1)
          throw new Error("Routing route constraint requires native callback transport.");
      } else if (operation.type === "setFirstSolutionEvaluator") {
        let evaluator = await registerTransitMatrix(module, modelHandle, operation.transitMatrix, message.transitMatrixDimension);
        if (await ccallNumber(module, "routing_set_first_solution_evaluator", ["number", "number"], [modelHandle, evaluator]) !== 1)
          throw new Error("Failed to set native Routing first-solution evaluator.");
      } else if (operation.type === "setPrimaryConstrainedDimension") {
        if (await withWasmCString(module, operation.dimensionName, (name) => ccallNumber(module, "routing_set_primary_constrained_dimension", ["number", "number"], [modelHandle, name])) !== 1) throw new Error("Routing primary constrained dimension does not exist.");
      } else if (operation.type === "setArcCostEvaluatorOfVehicles") {
        if (!operation.vehicles.length || operation.vehicles.some((vehicle) => !Number.isInteger(vehicle) || vehicle < 0 || vehicle >= message.numVehicles))
          throw new Error("Routing arc-cost vehicle is out of range.");
        let index = await registerTransitMatrix(module, modelHandle, operation.transitMatrix, message.transitMatrixDimension);
        for (let vehicle of operation.vehicles) await ccallNumber(
          module,
          "routing_set_arc_cost_evaluator_of_vehicle",
          ["number", "number", "number"],
          [modelHandle, index, vehicle]
        );
      } else if (operation.type === "addDimension") {
        let index = await registerTransitMatrix(module, modelHandle, operation.transitMatrix, message.transitMatrixDimension, operation.unaryTransit);
        await withWasmCString(module, operation.name, async (namePtr) => {
          await ccallNumber(
            module,
            "routing_add_dimension",
            ["number", "number", "bigint", "bigint", "number", "number"],
            [modelHandle, index, operation.slackMax, operation.capacity, operation.fixStartCumulToZero ? 1 : 0, namePtr]
          );
        });
      } else if (operation.type === "addDimensionWithVehicleCapacity") {
        let index = await registerTransitMatrix(module, modelHandle, operation.transitMatrix, message.transitMatrixDimension, operation.unaryTransit), capacities = copyInt64Array(module, operation.capacities);
        try {
          await withWasmCString(module, operation.name, async (namePtr) => {
            await ccallNumber(
              module,
              "routing_add_dimension_with_vehicle_capacity",
              ["number", "number", "bigint", "number", "number", "number", "number"],
              [modelHandle, index, operation.slackMax, capacities.ptr, capacities.length, operation.fixStartCumulToZero ? 1 : 0, namePtr]
            );
          });
        } finally {
          module._free(capacities.ptr);
        }
      } else if (operation.type === "addDimensionWithVehicleTransits") {
        let evaluatorIndices = [];
        for (let [i, matrix] of operation.transitMatrices.entries())
          evaluatorIndices.push(await registerTransitMatrix(module, modelHandle, matrix, message.transitMatrixDimension, operation.unaryTransits?.[i]));
        let evaluatorsPtr = copyInt32Array(module, evaluatorIndices);
        try {
          await withWasmCString(module, operation.name, async (namePtr) => {
            await ccallNumber(
              module,
              "routing_add_dimension_with_vehicle_transits",
              ["number", "number", "number", "bigint", "bigint", "number", "number"],
              [modelHandle, evaluatorsPtr, evaluatorIndices.length, operation.slackMax, operation.capacity, operation.fixStartCumulToZero ? 1 : 0, namePtr]
            );
          });
        } finally {
          module._free(evaluatorsPtr);
        }
      } else if (operation.type === "addDependentDimension") {
        if (operation.transitMatrices.length !== message.numVehicles || operation.dependentMatrices.length !== message.numVehicles || operation.capacities.length !== message.numVehicles)
          throw new RangeError("Routing dependent dimension requires one evaluator and capacity per vehicle.");
        let fixed = [], dependent = [];
        for (let [i, matrix] of operation.transitMatrices.entries())
          fixed.push(await registerTransitMatrix(module, modelHandle, matrix, message.transitMatrixDimension, operation.unaryTransits?.[i]));
        for (let matrix of operation.dependentMatrices) dependent.push(await registerStateDependentMatrix(module, modelHandle, matrix));
        let pointers = [];
        try {
          let fixedPtr = copyInt32Array(module, fixed);
          pointers.push(fixedPtr);
          let dependentPtr = copyInt32Array(module, dependent);
          pointers.push(dependentPtr);
          let limits = copyInt64Array(module, operation.capacities);
          pointers.push(limits.ptr);
          let add = (basePtr) => withWasmCString(module, operation.name, (namePtr) => ccallNumber(
            module,
            "routing_add_dependent_dimension",
            ["number", "number", "number", "number", "number", "bigint", "number", "number", "number"],
            [modelHandle, fixedPtr, dependentPtr, fixed.length, basePtr, operation.slackMax, limits.ptr, Number(operation.fixStartCumulToZero), namePtr]
          ));
          if ((operation.baseDimension === void 0 ? await add(0) : await withWasmCString(module, operation.baseDimension, add)) !== 1) throw new Error("Invalid Routing dependent dimension or cumul domain coverage.");
        } finally {
          for (let pointer of pointers) module._free(pointer);
        }
      } else if (operation.type === "addDimensionWithVehicleTransitAndCapacity") {
        if (operation.transitMatrices.length !== message.numVehicles || operation.capacities.length !== message.numVehicles)
          throw new RangeError("Routing dimension requires one evaluator and capacity per vehicle.");
        let evaluatorIndices = [];
        for (let [i, matrix] of operation.transitMatrices.entries())
          evaluatorIndices.push(await registerTransitMatrix(module, modelHandle, matrix, message.transitMatrixDimension, operation.unaryTransits?.[i]));
        let evaluatorsPtr = copyInt32Array(module, evaluatorIndices);
        try {
          let capacities = copyInt64Array(module, operation.capacities);
          try {
            if (await withWasmCString(module, operation.name, (namePtr) => ccallNumber(
              module,
              "routing_add_dimension_with_vehicle_transit_and_capacity",
              ["number", "number", "number", "bigint", "number", "number", "number", "number"],
              [
                modelHandle,
                evaluatorsPtr,
                evaluatorIndices.length,
                operation.slackMax,
                capacities.ptr,
                capacities.length,
                operation.fixStartCumulToZero ? 1 : 0,
                namePtr
              ]
            )) !== 1) throw new Error("Routing failed to add vehicle transit/capacity dimension.");
          } finally {
            module._free(capacities.ptr);
          }
        } finally {
          module._free(evaluatorsPtr);
        }
      } else if (operation.type === "addTypeRequirement") {
        let pointer = copyInt32Array(module, operation.requiredTypeAlternatives);
        try {
          if (await ccallNumber(
            module,
            "routing_add_type_requirement",
            ["number", "number", "number", "number", "number"],
            [modelHandle, operation.kind, operation.dependentType, pointer, operation.requiredTypeAlternatives.length]
          ) !== 1) throw new Error("Invalid Routing type requirement kind or visit type.");
        } finally {
          module._free(pointer);
        }
      } else if (operation.type === "setVisitType") {
        if (await ccallNumber(
          module,
          "routing_set_visit_type",
          ["number", "bigint", "number", "number"],
          [modelHandle, toInt64(operation.index), operation.visitType, operation.policy]
        ) !== 1) throw new Error("Invalid Routing visit-type index, type or policy.");
      } else if (operation.type === "addHardTypeIncompatibility") {
        if (await ccallNumber(
          module,
          "routing_add_hard_type_incompatibility",
          ["number", "number", "number"],
          [modelHandle, operation.type1, operation.type2]
        ) !== 1) throw new Error("Routing hard incompatibility references an unknown visit type.");
      } else if (operation.type === "addTemporalTypeIncompatibility") {
        if (await ccallNumber(
          module,
          "routing_add_temporal_type_incompatibility",
          ["number", "number", "number"],
          [modelHandle, operation.type1, operation.type2]
        ) !== 1) throw new Error("Routing temporal incompatibility references an unknown visit type.");
      } else if (operation.type === "setNextValues") {
        let values = copyInt64Array(module, Array.from(operation.values, (value) => toIndex(value, "Routing successor value", message.transitMatrixDimension - 1)));
        try {
          if (await ccallNumber(
            module,
            "routing_set_next_values",
            ["number", "bigint", "number", "number"],
            [modelHandle, toInt64(operation.index), values.ptr, values.length]
          ) !== 1) throw new Error("Routing successor domain has an invalid index or value.");
        } finally {
          module._free(values.ptr);
        }
      } else if (operation.type === "setVehicleValues") {
        let values = Array.from(operation.values, (value) => {
          let exact = toInt64(value, "Routing vehicle domain value");
          if (exact < -1n || exact >= BigInt(message.numVehicles)) throw new RangeError("Invalid Routing vehicle domain value.");
          return Number(exact);
        }), pointer = copyInt32Array(module, values);
        try {
          if (await ccallNumber(
            module,
            "routing_set_vehicle_values",
            ["number", "bigint", "number", "number"],
            [modelHandle, toInt64(operation.index), pointer, values.length]
          ) !== 1) throw new Error("Routing vehicle domain has an invalid index or value.");
        } finally {
          module._free(pointer);
        }
      } else if (operation.type === "setAllowedVehiclesForIndex") {
        let vehicles = operation.vehicles.map((vehicle) => toIndex(vehicle, "Routing eligible vehicle", message.numVehicles - 1)), pointer = copyInt32Array(module, vehicles);
        try {
          if (await ccallNumber(
            module,
            "routing_set_allowed_vehicles_for_index",
            ["number", "number", "number", "bigint"],
            [modelHandle, pointer, vehicles.length, toInt64(operation.index)]
          ) !== 1) throw new Error("Routing vehicle eligibility has invalid vehicles or index.");
        } finally {
          module._free(pointer);
        }
      } else if (operation.type === "setActiveValues") {
        let values = Array.from(operation.values, (value) => toIndex(value, "Routing active domain value", 1)), pointer = copyInt32Array(module, values);
        try {
          if (await ccallNumber(
            module,
            "routing_set_active_values",
            ["number", "bigint", "number", "number"],
            [modelHandle, toInt64(operation.index), pointer, values.length]
          ) !== 1) throw new Error("Routing active domain has an invalid index or value.");
        } finally {
          module._free(pointer);
        }
      } else if (operation.type === "setDimensionValue") {
        if (await withWasmCString(module, operation.dimensionName, (namePtr) => ccallNumber(
          module,
          "routing_dimension_set_value",
          ["number", "number", "number", "number", "bigint"],
          [modelHandle, namePtr, routingDimensionValueKinds[operation.setting], operation.vehicle ?? -1, toInt64(operation.value)]
        )) !== 1) throw new Error("Routing dimension setting has an unknown dimension, invalid kind, vehicle or value.");
      } else if (operation.type === "modifyDomain") {
        let values = copyInt64Array(module, operation.values);
        try {
          if (await withWasmCString(module, operation.variable.dimensionName, (name) => ccallNumber(
            module,
            "routing_modify_domain",
            ["number", "number", "number", "bigint", "number", "bigint", "bigint", "number", "number", "number"],
            [
              modelHandle,
              operation.variable.kind,
              name,
              BigInt(operation.variable.index),
              operation.action,
              operation.lower,
              operation.upper,
              values.ptr,
              values.length,
              operation.variable.resourceGroup ?? 0
            ]
          )) !== 1) throw new Error("Invalid Routing domain operation.");
        } finally {
          module._free(values.ptr);
        }
      } else if (operation.type === "addLinearConstraint") {
        let left = await createLinearExpression(module, modelHandle, operation.left), right = await createLinearExpression(module, modelHandle, operation.right);
        if (operation.conditions?.length || operation.booleanConditions?.length) {
          let conditions = [];
          for (let condition of operation.conditions ?? []) conditions.push(
            await createLinearExpression(module, modelHandle, condition.left),
            await createLinearExpression(module, modelHandle, condition.right),
            condition.comparison
          );
          let booleanConditions = [];
          for (let condition of operation.booleanConditions ?? []) booleanConditions.push(await createBooleanExpression(module, modelHandle, condition));
          let booleanPointer = copyInt32Array(module, booleanConditions), pointer = 0;
          try {
            if (pointer = copyInt32Array(module, conditions), await ccallNumber(
              module,
              "routing_add_conditional_linear_constraint",
              ["number", "number", "number", "number", "number", "number", "number", "number"],
              [modelHandle, left, right, operation.comparison, pointer, operation.conditions?.length ?? 0, booleanPointer, booleanConditions.length]
            ) !== 1)
              throw new Error("Invalid Routing conditional comparison.");
          } finally {
            pointer && module._free(pointer), module._free(booleanPointer);
          }
        } else if (await ccallNumber(
          module,
          "routing_add_linear_constraint",
          ["number", "number", "number", "number"],
          [modelHandle, left, right, operation.comparison]
        ) !== 1) throw new Error("Invalid Routing comparison.");
      } else if (operation.type === "addFinalizer") {
        if (await withWasmCString(module, operation.dimensionName, (namePtr) => ccallNumber(
          module,
          "routing_add_finalizer",
          ["number", "number", "number", "bigint", "number", "bigint", "number", "bigint", "number"],
          [
            modelHandle,
            operation.variableKind,
            namePtr,
            toInt64(operation.index),
            operation.kind,
            toInt64(operation.target),
            operation.weight === void 0 ? 0 : 1,
            toInt64(operation.weight ?? 0n),
            operation.resourceGroup ?? 0
          ]
        )) !== 1) throw new Error("Routing finalizer has an invalid variable, dimension or kind.");
      } else if (operation.type === "setSlackBounds") {
        if (await withWasmCString(module, operation.dimensionName, (namePtr) => ccallNumber(
          module,
          "routing_dimension_set_slack_bounds",
          ["number", "number", "bigint", "bigint", "bigint"],
          [modelHandle, namePtr, toInt64(operation.index), toInt64(operation.lower), toInt64(operation.upper)]
        )) !== 1) throw new Error("Routing slack bounds have an unknown dimension, invalid index or reversed range.");
      } else if (operation.type === "setCumulBounds") {
        if (await withWasmCString(module, operation.dimensionName, (namePtr) => ccallNumber(
          module,
          "routing_dimension_set_cumul_bounds",
          ["number", "number", "bigint", "bigint", "bigint"],
          [modelHandle, namePtr, toInt64(operation.index), operation.lower, operation.upper]
        )) !== 1) throw new Error("Routing cumul bounds have an unknown dimension, invalid index or reversed range.");
      } else if (operation.type === "addNodePrecedence") {
        if (await withWasmCString(module, operation.dimensionName, (namePtr) => ccallNumber(
          module,
          "routing_dimension_add_node_precedence",
          ["number", "number", "bigint", "bigint", "bigint", "number"],
          [modelHandle, namePtr, toInt64(operation.first), toInt64(operation.second), operation.offset, operation.performedConstraint ?? 0]
        )) !== 1) throw new Error("Routing node precedence has an unknown dimension or invalid indices.");
      } else if (operation.type === "addConstantDimension")
        await withWasmCString(module, operation.name, async (namePtr) => {
          await ccallNumber(
            module,
            operation.slackMax === void 0 ? "routing_add_constant_dimension" : "routing_add_constant_dimension_with_slack",
            operation.slackMax === void 0 ? ["number", "bigint", "bigint", "number", "number"] : ["number", "bigint", "bigint", "bigint", "number", "number"],
            operation.slackMax === void 0 ? [modelHandle, operation.value, operation.capacity, operation.fixStartCumulToZero ? 1 : 0, namePtr] : [modelHandle, operation.value, operation.capacity, operation.slackMax, operation.fixStartCumulToZero ? 1 : 0, namePtr]
          );
        });
      else if (operation.type === "addVectorDimension") {
        let values = copyInt64Array(module, operation.values);
        try {
          await withWasmCString(module, operation.name, async (namePtr) => {
            await ccallNumber(
              module,
              "routing_add_vector_dimension",
              ["number", "number", "number", "bigint", "number", "number"],
              [modelHandle, values.ptr, values.length, operation.capacity, operation.fixStartCumulToZero ? 1 : 0, namePtr]
            );
          });
        } finally {
          module._free(values.ptr);
        }
      } else if (operation.type === "addMatrixDimension") {
        let flat = operation.matrix.flat(), matrix = copyInt64Array(module, flat);
        try {
          await withWasmCString(module, operation.name, async (namePtr) => {
            await ccallNumber(
              module,
              "routing_add_matrix_dimension",
              ["number", "number", "number", "number", "bigint", "number", "number"],
              [modelHandle, matrix.ptr, matrix.length, operation.matrix.length, operation.capacity, operation.fixStartCumulToZero ? 1 : 0, namePtr]
            );
          });
        } finally {
          module._free(matrix.ptr);
        }
      } else if (operation.type === "addSoftSameVehicleConstraint") {
        let indices2 = copyInt64Array(module, operation.indices);
        try {
          if (await ccallNumber(
            module,
            "routing_add_soft_same_vehicle_constraint",
            ["number", "number", "number", "bigint"],
            [modelHandle, indices2.ptr, indices2.length, toInt64(operation.cost)]
          ) !== 1) throw new Error("Routing failed to add a soft same-vehicle constraint.");
        } finally {
          module._free(indices2.ptr);
        }
      } else if (operation.type === "setPickupDeliveryPolicy") {
        if (await ccallNumber(
          module,
          "routing_set_pickup_delivery_policy",
          ["number", "number", "number"],
          [modelHandle, toIndex(operation.vehicle, "Routing pickup/delivery vehicle", message.numVehicles - 1), toIndex(operation.policy, "Routing pickup/delivery policy", 2)]
        ) !== 1) throw new Error("Routing failed to set a pickup/delivery policy.");
      } else if (operation.type === "addDisjunction") {
        let indices2 = copyInt64Array(module, operation.indices);
        try {
          if (await ccallNumber(
            module,
            "routing_add_disjunction_with_options",
            ["number", "number", "number", "bigint", "number", "bigint", "number"],
            [
              modelHandle,
              indices2.ptr,
              indices2.length,
              operation.penalty ?? 0n,
              operation.penalty === void 0 ? 0 : 1,
              operation.maxCardinality ?? 1n,
              operation.penaltyCostBehavior ?? 0
            ]
          ) < 0) throw new Error("Routing failed to add disjunction indices.");
        } finally {
          module._free(indices2.ptr);
        }
      } else if (operation.type === "addPickupAndDeliverySets") {
        if (await ccallNumber(
          module,
          "routing_add_pickup_and_delivery_sets",
          ["number", "number", "number"],
          [
            modelHandle,
            toIndex(operation.pickupDisjunction, "pickup disjunction", 2147483647),
            toIndex(operation.deliveryDisjunction, "delivery disjunction", 2147483647)
          ]
        ) !== 1)
          throw new Error("Routing pickup/delivery sets have an invalid disjunction.");
      } else if (operation.type === "setPickupToDeliveryLimits") {
        let limits = copyInt64Array(module, operation.limits);
        try {
          if (await withWasmCString(module, operation.dimensionName, (name) => ccallNumber(
            module,
            "routing_set_pickup_to_delivery_limits",
            ["number", "number", "number", "number", "number"],
            [modelHandle, name, toIndex(operation.pairIndex, "pickup/delivery pair", 2147483647), limits.ptr, limits.length]
          )) !== 1) throw new Error("Routing pickup/delivery limit table has an invalid dimension, pair or size.");
        } finally {
          module._free(limits.ptr);
        }
      } else if (operation.type === "addPickupAndDelivery") {
        if (await ccallNumber(
          module,
          "routing_add_pickup_and_delivery",
          ["number", "bigint", "bigint"],
          [modelHandle, toInt64(operation.pickup), toInt64(operation.delivery)]
        ) !== 1) throw new Error("Routing failed to add pickup/delivery indices.");
      } else if (operation.type === "addVehicleEqualityConstraint") {
        if (await ccallNumber(
          module,
          "routing_add_vehicle_equality_constraint",
          ["number", "bigint", "bigint"],
          [modelHandle, toInt64(operation.left), toInt64(operation.right)]
        ) !== 1) throw new Error("Routing failed to add a vehicle equality constraint.");
      } else if (operation.type === "addCumulLessOrEqualConstraint") {
        if (await withWasmCString(module, operation.dimensionName, (namePtr) => ccallNumber(
          module,
          "routing_add_dimension_cumul_less_or_equal_constraint",
          ["number", "number", "bigint", "bigint"],
          [modelHandle, namePtr, toInt64(operation.left), toInt64(operation.right)]
        )) !== 1) throw new Error("Routing failed to add a cumul precedence constraint.");
      } else if (operation.type === "setCumulSoftBound") {
        if (await withWasmCString(module, operation.dimensionName, (namePtr) => ccallNumber(
          module,
          "routing_dimension_set_cumul_soft_bound",
          ["number", "number", "bigint", "bigint", "bigint", "number"],
          [modelHandle, namePtr, toInt64(operation.index), toInt64(operation.bound), toInt64(operation.coefficient), Number(operation.lower)]
        )) !== 1) throw new Error("Routing failed to set a soft cumul bound.");
      } else if (operation.type === "setSoftSpanUpperBound" || operation.type === "setQuadraticCostSoftSpanUpperBound") {
        let name = operation.type === "setSoftSpanUpperBound" ? "routing_dimension_set_soft_span_upper_bound" : "routing_dimension_set_quadratic_cost_soft_span_upper_bound";
        if (await withWasmCString(module, operation.dimensionName, (namePtr) => ccallNumber(
          module,
          name,
          ["number", "number", "bigint", "bigint", "number"],
          [modelHandle, namePtr, toInt64(operation.bound), toInt64(operation.cost), operation.vehicle]
        )) !== 1) throw new Error("Routing failed to set a soft span bound.");
      }
    for (let [groupIndex, group] of (message.resourceGroups ?? []).entries()) {
      for (let [resourceIndex, resource] of group.resources.entries()) {
        let start = copyInt64Array(module, resource.startDomain);
        try {
          let end = copyInt64Array(module, resource.endDomain);
          try {
            if (await withWasmCString(module, resource.dimensionName, (name) => ccallNumber(
              module,
              "routing_add_resource",
              ["number", "number", "number", "number", "number", "number", "number"],
              [modelHandle, groupIndex, name, start.ptr, start.length, end.ptr, end.length]
            )) !== resourceIndex) throw new Error("Invalid Routing resource attributes or dimension.");
          } finally {
            module._free(end.ptr);
          }
        } finally {
          module._free(start.ptr);
        }
      }
      for (let vehicle of group.requiredVehicles) if (await ccallNumber(
        module,
        "routing_require_resource",
        ["number", "number", "number"],
        [modelHandle, groupIndex, vehicle]
      ) !== 1) throw new Error("Invalid Routing resource vehicle.");
      for (let allowed of group.allowedResources) {
        let ptr = copyInt32Array(module, allowed.resources);
        try {
          if (await ccallNumber(
            module,
            "routing_allow_resources",
            ["number", "number", "number", "number", "number"],
            [modelHandle, groupIndex, allowed.vehicle, ptr, allowed.resources.length]
          ) !== 1) throw new Error("Invalid Routing resource eligibility.");
        } finally {
          module._free(ptr);
        }
      }
    }
    return { modelHandle, managerHandle, breakCount, travelHandles };
  } catch (error) {
    throw await deleteRoutingModel(module, { modelHandle, managerHandle }), error;
  } finally {
    startsPtr && module._free(startsPtr), endsPtr && module._free(endsPtr);
  }
}
async function solveRoutingWithModule(module, message, interruptible = !1, callbackId = 0) {
  if (message.validateSearchParameters) {
    let bytes = allocateWasmBytes(module, message.searchParametersProto, 1);
    try {
      return { status: 0, solution: null, searchParameterError: await withWasmCString(module, (message.searchParameterFields ?? []).join(","), (fields) => module.ccall(
        "routing_find_error_in_search_parameters",
        "string",
        ["number", "number", "number"],
        [bytes, message.searchParametersProto.length, fields],
        { async: !0 }
      )) };
    } finally {
      module._free(bytes);
    }
  }
  let models = [];
  try {
    let requests = [], seen = /* @__PURE__ */ new Set();
    for (let current = message; current; current = current.secondaryModel) {
      if (seen.has(current)) throw new Error("Routing secondary models must not form a cycle.");
      if (seen.add(current), message.secondaryModel && current.operations.some((operation) => operation.type === "addRouteConstraint"))
        throw new Error("Native Routing secondary-model optimization does not safely support whole-route callbacks.");
      requests.push(current), models.push(await createRoutingModel(module, current, callbackId));
    }
    for (let index = models.length - 1; index > 0; --index) {
      let current = requests[index], bytes = allocateWasmBytes(module, current.searchParametersProto, 1);
      try {
        if (!await withWasmCString(module, (current.searchParameterFields ?? []).join(","), (fields) => ccallNumber(
          module,
          "routing_set_secondary_model",
          Array(5).fill("number"),
          [models[index - 1].modelHandle, models[index].modelHandle, bytes, current.searchParametersProto.length, fields]
        ))) throw new Error(`Routing secondary model: ${module.ccall("routing_last_search_parameter_error", "string", [], [])}`);
      } finally {
        module._free(bytes);
      }
    }
    let { modelHandle, breakCount, travelHandles } = models[0];
    if (message.assignmentTransfer) {
      await closeModelWithParameters(module, modelHandle, message);
      let next = copyInt64Array(module, message.assignmentTransfer.nextValues);
      try {
        let vehicles = copyInt64Array(module, message.assignmentTransfer.vehicleValues);
        try {
          let encoded = await module.ccall(
            "routing_transfer_assignment",
            "string",
            Array(5).fill("number"),
            [modelHandle, next.ptr, next.length, vehicles.ptr, vehicles.length],
            { async: !0 }
          );
          if (!encoded) throw new Error(`Routing assignment transfer: ${module.ccall("routing_last_search_parameter_error", "string", [], [])}`);
          let data = JSON.parse(encoded);
          return { status: 0, solution: null, assignmentSeed: {
            objectiveMin: BigInt(data.objectiveMin),
            objectiveMax: BigInt(data.objectiveMax),
            intervals: [],
            variables: data.variables.map(({ variable, min, max }) => ({ variable, min: BigInt(min), max: BigInt(max) }))
          } };
        } finally {
          module._free(vehicles.ptr);
        }
      } finally {
        module._free(next.ptr);
      }
    }
    if (message.routeCostQuery) {
      let input = copyInt64Array(module, message.routeCostQuery.map(BigInt));
      try {
        let value = await module.ccall(
          "routing_get_route_cost",
          "string",
          ["number", "number", "number"],
          [modelHandle, input.ptr, input.length],
          { async: !0 }
        );
        if (!value) throw new Error(`Routing route cost: ${module.ccall("routing_last_search_parameter_error", "string", [], [])}`);
        return { status: 0, solution: null, routeCost: value === "null" ? null : BigInt(value) };
      } finally {
        module._free(input.ptr);
      }
    }
    if (message.modelQuery) {
      let query = message.modelQuery;
      (query.kind < 8 || query.kind >= 10 && query.kind <= 20 || query.kind === 24 || query.kind === 26 || query.kind === 27 || query.kind >= 28 && query.kind <= 30) && await closeModelWithParameters(module, modelHandle, message);
      let encoded;
      if (query.kind === 30) {
        let pointer = allocateWasmBytes(module, message.searchParametersProto, 1);
        try {
          encoded = await withWasmCString(module, (message.searchParameterFields ?? []).join(","), (paths) => module.ccall(
            "routing_inspect_model_parameters",
            "string",
            Array(5).fill("number"),
            [modelHandle, query.kind, pointer, message.searchParametersProto.length, paths],
            { async: !0 }
          ));
        } finally {
          module._free(pointer);
        }
      } else encoded = await module.ccall(
        "routing_inspect_model",
        "string",
        ["number", "number", "bigint", "bigint", "number", "bigint", "number", "number", "bigint"],
        [modelHandle, query.kind, query.index, query.otherIndex, query.vehicleOrClass, query.defaultValue, callbackId, query.predicateEvaluator ?? 0, query.thirdIndex ?? 0n],
        { async: !0 }
      );
      if (!encoded) throw new Error(`Routing model inspection: ${module.ccall("routing_last_search_parameter_error", "string", [], [])}`);
      let data = JSON.parse(encoded);
      return { status: 0, solution: null, modelInspection: {
        value: data.value === void 0 ? void 0 : BigInt(data.value),
        dimensionIndices: data.dimensionIndices,
        indices: data.indices,
        groups: data.groups,
        precedenceGroups: data.precedenceGroups
      } };
    }
    if (message.dimensionQuery) {
      let query = message.dimensionQuery;
      if (query.kind !== 6 && query.kind !== 8 && await closeModelWithParameters(module, modelHandle, message), query.kind === 13) {
        if (!message.initialAssignment?.snapshot) throw new Error("Shortest transition slack requires an assignment snapshot.");
        await loadAssignment(module, modelHandle, message.initialAssignment.snapshot);
      }
      let encoded = await withWasmCString(module, query.dimensionName, (name) => module.ccall(
        "routing_inspect_dimension",
        "string",
        ["number", "number", "number", "bigint", "bigint", "number", "bigint", "bigint", "number", "number", "number"],
        [
          modelHandle,
          name,
          query.kind,
          query.index,
          query.otherIndex,
          query.vehicleOrClass,
          query.lower,
          query.upper,
          query.pairIndex ?? 0,
          query.pickupAlternativeIndex ?? 0,
          query.deliveryAlternativeIndex ?? 0
        ],
        { async: !0 }
      ));
      if (!encoded) throw new Error(`Routing dimension inspection: ${module.ccall("routing_last_search_parameter_error", "string", [], [])}`);
      let data = JSON.parse(encoded);
      return { status: 0, solution: null, dimensionInspection: {
        value: data.value === void 0 ? void 0 : BigInt(data.value),
        hasPiecewiseLinearCost: data.hasPiecewiseLinearCost,
        nodePrecedences: data.nodePrecedences.map(({ first, second, offset, performedConstraint }) => ({ first: BigInt(first), second: BigInt(second), offset: BigInt(offset), performedConstraint })),
        intervals: data.intervals.map(({ start, end }) => ({ start: BigInt(start), end: BigInt(end) })),
        costSegments: data.costSegments.map(({ pointX, pointY, slope, otherPointX }) => ({ pointX: BigInt(pointX), pointY: BigInt(pointY), slope: BigInt(slope), otherPointX: BigInt(otherPointX) }))
      } };
    }
    if (message.pickupDeliveryInspectionIndex !== void 0) {
      let index = toIndex(message.pickupDeliveryInspectionIndex, "Routing pickup/delivery index", message.transitMatrixDimension - message.numVehicles - 1), position = async (delivery2) => {
        let field = (kind) => ccallNumber(module, "routing_pickup_delivery_position", Array(4).fill("number"), [modelHandle, index, delivery2, kind]), pairIndex = await field(0);
        if (pairIndex < -1) throw new Error("Invalid native pickup/delivery inspection.");
        return { position: pairIndex < 0 ? void 0 : { pairIndex, alternativeIndex: await field(1) }, classified: !!await field(2) };
      }, pickup = await position(0), delivery = await position(1);
      return { status: 0, solution: null, pickupDeliveryInspection: { pickup: pickup.position, delivery: delivery.position, isPickup: pickup.classified, isDelivery: delivery.classified } };
    }
    if (message.breakInspection) {
      let { dimensionName, vehicle } = message.breakInspection;
      return await withWasmCString(module, dimensionName, async (name) => {
        let value = async (kind, index = 0) => {
          let result = await ccallBigInt(module, "routing_break_configuration_value", Array(5).fill("number"), [modelHandle, name, vehicle, kind, index]);
          if (result === -2n) throw new Error(module.ccall("routing_last_break_error", "string", [], []));
          return result;
        }, hasBreakConstraints = !!await value(0), configuration = { hasBreakConstraints, intervals: [], distanceDuration: [] };
        if (hasBreakConstraints) {
          let intervals = Number(await value(1)), pairs = Number(await value(3));
          for (let i = 0; i < intervals; ++i) configuration.intervals.push(Number(await value(2, i)));
          for (let i = 0; i < pairs; ++i) configuration.distanceDuration.push({ distance: await value(4, i), duration: await value(5, i) });
          let pre = Number(await value(6)), post = Number(await value(7));
          configuration.preTravelEvaluator = travelHandles.get(pre) ?? pre, configuration.postTravelEvaluator = travelHandles.get(post) ?? post;
        }
        return { status: 0, solution: null, breakConfiguration: configuration };
      });
    }
    if (message.inspectActivityGroups) {
      module.ccall("routing_close_model", null, ["number"], [modelHandle]);
      let read = async (group) => {
        let length = await ccallNumber(module, "routing_activity_groups", Array(4).fill("number"), [modelHandle, group, 0, 0]);
        if (length < 0) throw new Error("Invalid native Routing activity group.");
        if (length === 0) return [];
        let pointer = allocateWasm(module, length * 4);
        try {
          if (await ccallNumber(module, "routing_activity_groups", Array(4).fill("number"), [modelHandle, group, pointer, length]) !== length)
            throw new Error("Native Routing activity-group size changed.");
          return Array.from(new Int32Array(module.HEAPU8.buffer, pointer, length));
        } finally {
          module._free(pointer);
        }
      }, groups = await read(-1), count2 = await ccallNumber(module, "routing_activity_group_count", ["number"], [modelHandle]);
      if (count2 < 0) throw new Error("Invalid native Routing activity-group count.");
      let members = [];
      for (let group = 0; group < count2; ++group) members.push(await read(group));
      return { status: 0, solution: null, localSearchProfile: "", automaticFirstSolutionStrategy: 0, activityGroups: { groups, members } };
    }
    if (message.resourceInspectionGroup !== void 0) {
      let group = toIndex(message.resourceInspectionGroup, "Routing resource group", (message.resourceGroups?.length ?? 0) - 1);
      module.ccall("routing_close_model", null, ["number"], [modelHandle]);
      let count2 = await ccallNumber(module, "routing_resource_classes_count", ["number", "number"], [modelHandle, group]);
      if (count2 < 0) throw new Error("Invalid native Routing resource inspection group.");
      let readArray = async (name, types, args, exact) => {
        let length = await ccallNumber(module, name, [...types, "number", "number"], [...args, 0, 0]);
        if (length < 0) throw new Error("Invalid native Routing resource inspection.");
        if (length === 0) return [];
        let width = exact ? 8 : 4, pointer = allocateWasm(module, width * length);
        try {
          if (await ccallNumber(module, name, [...types, "number", "number"], [...args, pointer, length]) !== length) throw new Error("Native Routing resource inspection size changed.");
          let view = new DataView(module.HEAPU8.buffer, pointer, width * length);
          return Array.from({ length }, (_, index) => exact ? view.getBigInt64(index * width, !0) : view.getInt32(index * width, !0));
        } finally {
          module._free(pointer);
        }
      }, attributes = async (index, forClass) => {
        let result = [];
        for (let dimensionName of message.dimensionNames) {
          let domains = await withWasmCString(module, dimensionName, async (name) => {
            let args = [modelHandle, group, index, name, forClass ? 1 : 0], types = ["number", "number", "number", "number", "number", "number"];
            return {
              startDomain: await readArray("routing_resource_attributes", types, [...args, 0], !0),
              endDomain: await readArray("routing_resource_attributes", types, [...args, 1], !0)
            };
          });
          result.push({ dimensionName, ...domains });
        }
        return result;
      }, resourceInspection = { affectedDimensions: [], resources: [], classes: [] };
      for (let dimensionName of message.dimensionNames) {
        let affected = await withWasmCString(module, dimensionName, (name) => ccallNumber(
          module,
          "routing_resource_dimension_affected",
          ["number", "number", "number"],
          [modelHandle, group, name]
        ));
        if (affected < 0) throw new Error("Unknown native Routing resource inspection dimension.");
        affected && resourceInspection.affectedDimensions.push(dimensionName);
      }
      for (let resource = 0; resource < message.resourceGroups[group].resources.length; ++resource) {
        let classIndex = await ccallNumber(module, "routing_resource_class_index", ["number", "number", "number"], [modelHandle, group, resource]);
        if (classIndex < 0) throw new Error("Native Routing model did not compute resource classes.");
        resourceInspection.resources.push({ classIndex, dimensionAttributes: await attributes(resource, !1) });
      }
      for (let resourceClass = 0; resourceClass < count2; ++resourceClass) resourceInspection.classes.push({
        resourceIndices: await readArray("routing_resources_in_class", ["number", "number", "number"], [modelHandle, group, resourceClass], !1),
        dimensionAttributes: await attributes(resourceClass, !0)
      });
      return { status: 0, solution: null, resourceInspection, localSearchProfile: "", automaticFirstSolutionStrategy: 0 };
    }
    if (message.domainQueries?.length) {
      let domainResults = [];
      for (let query of message.domainQueries) {
        let pointer = allocateWasm(module, 40);
        try {
          if (await withWasmCString(module, query.variable.dimensionName, (name) => ccallNumber(
            module,
            "routing_inspect_variable",
            ["number", "number", "number", "bigint", "number", "bigint", "number", "number", "number"],
            [
              modelHandle,
              query.variable.kind,
              name,
              BigInt(query.variable.index),
              query.containsValue === void 0 ? 0 : 1,
              query.containsValue ?? 0n,
              query.softLowerBound === void 0 ? 0 : query.softLowerBound ? 1 : 2,
              pointer,
              query.variable.resourceGroup ?? 0
            ]
          )) !== 1) throw new Error("Invalid Routing variable domain query.");
          let view = new DataView(module.HEAPU8.buffer, pointer, 40), flags = view.getBigInt64(24, !0);
          domainResults.push({
            min: view.getBigInt64(0, !0),
            max: view.getBigInt64(8, !0),
            size: view.getBigUint64(16, !0),
            bound: (flags & 1n) !== 0n,
            ...query.softLowerBound === void 0 ? {} : { softBound: view.getBigInt64(32, !0) },
            ...query.containsValue === void 0 ? {} : { contains: (flags & 2n) !== 0n }
          });
        } finally {
          module._free(pointer);
        }
      }
      return { status: 0, solution: null, localSearchProfile: "", automaticFirstSolutionStrategy: 0, domainResults };
    }
    if (message.arcCostQueries?.length) {
      module.ccall("routing_close_model", null, ["number"], [modelHandle]);
      let arcCosts = [];
      for (let query of message.arcCostQueries)
        arcCosts.push(module.ccall(
          "routing_get_arc_cost_for_vehicle",
          "bigint",
          ["number", "bigint", "bigint", "number"],
          [modelHandle, query.fromIndex, query.toIndex, query.vehicle]
        ));
      return { status: 0, solution: null, localSearchProfile: "", automaticFirstSolutionStrategy: 0, arcCosts };
    }
    let dimensionVariableKinds = [
      2 /* ROUTING_VARIABLE_SLACK */,
      6 /* ROUTING_VARIABLE_TRANSIT */,
      7 /* ROUTING_VARIABLE_FIXED_TRANSIT */
    ], captureGroups = message.dimensionNames.flatMap((dimensionName) => dimensionVariableKinds.map((kind) => ({
      kind,
      dimensionName,
      count: message.transitMatrixDimension - message.numVehicles
    })));
    for (let kind of [8 /* ROUTING_VARIABLE_ACTIVE_VEHICLE */, 9 /* ROUTING_VARIABLE_ROUTE_CONSIDERED */])
      captureGroups.push({ kind, dimensionName: "", count: message.numVehicles });
    captureGroups.push({
      kind: 11 /* ROUTING_VARIABLE_BOOLEAN */,
      dimensionName: "",
      count: message.operations.filter((operation) => operation.type === "addBooleanVariable").length
    }), captureGroups.push({
      kind: 12 /* ROUTING_VARIABLE_EXPRESSION */,
      dimensionName: "",
      count: message.operations.filter((operation) => operation.type === "addIntegerExpression").length
    });
    for (let group of captureGroups)
      if (await withWasmCString(module, group.dimensionName, (name) => ccallNumber(
        module,
        "routing_capture_assignment_variables",
        ["number", "number", "number"],
        [modelHandle, group.kind, name]
      )) !== 1) throw new Error("Failed to capture native Routing assignment variables.");
    let locksApplied;
    if ((message.inspectCumulOptimizers || message.routeLocks || message.inspectPreAssignment || message.firstSolutionHint || message.initialAssignment?.snapshot || message.assignmentAction !== void 0 && message.assignmentAction !== 0 /* SOLVE */) && await closeModelWithParameters(module, modelHandle, message), message.inspectCumulOptimizers) {
      let dimensions = async (global) => {
        let count2 = await ccallNumber(module, "routing_cumul_optimizer_count", ["number", "number"], [modelHandle, global]);
        if (count2 < 0) throw new Error("Native Routing cumul optimizer inspection failed.");
        let names = [];
        for (let index = 0; index < count2; ++index) names.push(await module.ccall(
          "routing_cumul_optimizer_dimension_name",
          "string",
          ["number", "number", "number"],
          [modelHandle, global, index],
          { async: !0 }
        ));
        return names;
      };
      return { status: 0, solution: null, cumulOptimizers: { globalDimensions: await dimensions(1), localDimensions: await dimensions(0) } };
    }
    if (message.routeLocks) {
      let { routes, closeRoutes } = message.routeLocks;
      locksApplied = await withWasmAllocations(module, async (allocate) => {
        let values = BigInt64Array.from(routes.flat(), (value) => toInt64(value)), lengths = Int32Array.from(routes, (route) => route.length);
        return await ccallNumber(
          module,
          "routing_apply_locks",
          Array(5).fill("number"),
          [
            modelHandle,
            allocate(new Uint8Array(values.buffer), 8),
            allocate(new Uint8Array(lengths.buffer), 4),
            routes.length,
            closeRoutes ? 1 : 0
          ]
        ) === 1;
      });
    }
    if (message.inspectPreAssignment) {
      let preAssignment = {};
      for (let index = 0; index < message.transitMatrixDimension - message.numVehicles; ++index) {
        let next = await ccallBigInt(module, "routing_preassignment_next", ["number", "number"], [modelHandle, index]);
        next >= 0n && (preAssignment[index] = toIndex(next, "Routing preassignment next index"));
      }
      return {
        status: 0,
        solution: null,
        localSearchProfile: "",
        automaticFirstSolutionStrategy: 0,
        preAssignment,
        ...locksApplied === void 0 ? {} : { locksApplied }
      };
    }
    if (message.firstSolutionHint && (await loadAssignment(module, modelHandle, message.firstSolutionHint), await ccallNumber(module, "routing_set_first_solution_hint", ["number"], [modelHandle]) !== 1))
      throw new Error("Failed to set native Routing first-solution hint.");
    let action = message.assignmentAction ?? 0 /* SOLVE */;
    if (action !== 0 /* SOLVE */ && !await ccallNumber(
      module,
      "routing_configure_assignment_workflow",
      Array(5).fill("number"),
      [modelHandle, action, message.packingDurationSeconds ?? 0, message.checkSolutionInCp === !1 ? 0 : 1, message.callAtSolutionMonitors ? 1 : 0]
    ))
      throw new Error("Failed to configure Routing assignment operation.");
    for (let candidate of message.candidateAssignments ?? [])
      if (await loadAssignment(module, modelHandle, candidate), !await ccallNumber(module, "routing_add_candidate_assignment", ["number"], [modelHandle]))
        throw new Error("Failed to load Routing starting assignment.");
    let ok, initialAssignment = message.initialAssignment;
    if (initialAssignment?.snapshot)
      await loadAssignment(module, modelHandle, initialAssignment.snapshot), ok = message.readAssignmentOnly ? await ccallNumber(module, "routing_restore_assignment", ["number", "number"], [modelHandle, interruptible ? 1 : 0]) : await solveWithSearchParameters(module, modelHandle, message, !0, interruptible);
    else if (initialAssignment) {
      let routes = initialAssignment.routes, values = copyInt64Array(module, routes.flat()), routeLengthsPtr = 0;
      try {
        routeLengthsPtr = copyInt32Array(module, routes.map((route) => route.length));
        let bytes = message.searchParametersProto ?? new Uint8Array(), parametersPtr = allocateWasmBytes(module, bytes, 1), read;
        try {
          read = await withWasmCString(module, (message.searchParameterFields ?? []).join(","), (fieldPaths) => ccallNumber(
            module,
            "routing_read_assignment_from_routes_proto",
            ["number", "number", "number", "number", "number", "number", "number", "number", "number"],
            [
              modelHandle,
              values.ptr,
              routeLengthsPtr,
              routes.length,
              initialAssignment.ignoreInactiveIndices ? 1 : 0,
              parametersPtr,
              bytes.length,
              fieldPaths,
              interruptible ? 1 : 0
            ]
          ));
        } finally {
          module._free(parametersPtr);
        }
        if (read < 0) throw new Error(`Routing search parameters: ${module.ccall("routing_last_search_parameter_error", "string", [], [])}`);
        ok = read === 1 && !message.readAssignmentOnly ? await solveWithSearchParameters(module, modelHandle, message, !0, interruptible) : read;
      } finally {
        module._free(values.ptr), routeLengthsPtr && module._free(routeLengthsPtr);
      }
    } else
      ok = await solveWithSearchParameters(module, modelHandle, message, !1, interruptible);
    let nativeStatus = await ccallNumber(module, "routing_status", ["number"], [modelHandle]), status = ok !== 1 && message.initialAssignment && nativeStatus === 0 ? 3 : nativeStatus, localSearchProfile = module.ccall("routing_local_search_profile", "string", ["number"], [modelHandle]), automaticFirstSolutionStrategy = await ccallNumber(module, "routing_get_automatic_first_solution_strategy", ["number"], [modelHandle]), parameterBytes = allocateWasmBytes(module, message.searchParametersProto, 1), firstSolutionCounters;
    try {
      firstSolutionCounters = await withWasmCString(module, (message.searchParameterFields ?? []).join(","), async (fields) => [
        await ccallBigInt(
          module,
          "routing_first_solution_statistic",
          Array(5).fill("number"),
          [modelHandle, 0, parameterBytes, message.searchParametersProto.length, fields]
        ),
        await ccallBigInt(
          module,
          "routing_first_solution_statistic",
          Array(5).fill("number"),
          [modelHandle, 1, parameterBytes, message.searchParametersProto.length, fields]
        )
      ]);
    } finally {
      module._free(parameterBytes);
    }
    let searchStatistics = {
      numDecisionsInFirstSolution: firstSolutionCounters[0] < 0n ? null : firstSolutionCounters[0],
      numRejectsInFirstSolution: firstSolutionCounters[1] < 0n ? null : firstSolutionCounters[1],
      numCpSatCallsInLpScheduling: await ccallBigInt(module, "routing_search_statistic", ["number", "number"], [modelHandle, 0]),
      numGlopCallsInLpScheduling: await ccallBigInt(module, "routing_search_statistic", ["number", "number"], [modelHandle, 1]),
      numMinCostFlowCalls: await ccallBigInt(module, "routing_search_statistic", ["number", "number"], [modelHandle, 2]),
      numCpSatCallsInRouting: await ccallBigInt(module, "routing_search_statistic", ["number", "number"], [modelHandle, 3]),
      numGeneralizedCpSatCallsInRouting: await ccallBigInt(module, "routing_search_statistic", ["number", "number"], [modelHandle, 4])
    }, metadata = {
      status,
      localSearchProfile,
      automaticFirstSolutionStrategy,
      searchStatistics,
      objectiveLowerBound: await ccallBigInt(module, "routing_objective_lower_bound", ["number"], [modelHandle]),
      ...action === 1 /* PACK */ ? { timeLimitReached: !!await ccallNumber(
        module,
        "routing_packing_time_limit_reached",
        ["number"],
        [modelHandle]
      ) } : {},
      ...action === 6 /* LOWER_BOUND */ ? { computedLowerBound: await ccallBigInt(
        module,
        "routing_computed_lower_bound",
        ["number"],
        [modelHandle]
      ) } : {},
      ...action === 7 /* CHECK_FEASIBILITY */ ? { assignmentFeasible: !!await ccallNumber(
        module,
        "routing_assignment_feasible",
        ["number"],
        [modelHandle]
      ) } : {}
    };
    if (ok !== 1) return { ...metadata, solution: null };
    let readSolution = async () => {
      let starts = [], ends = [], nextValues = Array.from({ length: message.transitMatrixDimension }, (_, index) => index), vehicleValues = [];
      for (let index = 0; index < message.transitMatrixDimension; ++index)
        vehicleValues.push(await ccallNumber(
          module,
          "routing_assignment_vehicle_value",
          ["number", "bigint"],
          [modelHandle, toInt64(index)]
        ));
      let dimensionCumulValues = /* @__PURE__ */ Object.create(null), dimensionCumulMaxs = /* @__PURE__ */ Object.create(null);
      for (let vehicle = 0; vehicle < message.numVehicles; vehicle++) {
        let index = toIndex(await ccallBigInt(module, "routing_start", ["number", "number"], [modelHandle, vehicle]), "route start index");
        for (starts.push(index); await ccallNumber(module, "routing_is_end", ["number", "bigint"], [modelHandle, toInt64(index)]) !== 1; ) {
          let next = toIndex(await ccallBigInt(module, "routing_next_value", ["number", "bigint"], [modelHandle, toInt64(index)]), "next index");
          nextValues[index] = next, index = next;
        }
        ends.push(index);
      }
      for (let dimensionName of message.dimensionNames)
        dimensionCumulValues[dimensionName] = [], dimensionCumulMaxs[dimensionName] = [], await withWasmCString(module, dimensionName, async (namePtr) => {
          for (let index = 0; index < message.transitMatrixDimension; index++)
            dimensionCumulValues[dimensionName][index] = await ccallBigInt(
              module,
              "routing_assignment_dimension_cumul_value",
              ["number", "number", "bigint"],
              [modelHandle, namePtr, toInt64(index)]
            ), dimensionCumulMaxs[dimensionName][index] = await ccallBigInt(
              module,
              "routing_assignment_dimension_cumul_max",
              ["number", "number", "bigint"],
              [modelHandle, namePtr, toInt64(index)]
            );
        });
      let assignmentVariables = [], boundsPointer = allocateWasm(module, 16);
      try {
        for (let group of captureGroups) await withWasmCString(module, group.dimensionName, async (name) => {
          for (let index = 0; index < group.count; ++index) {
            if (await ccallNumber(
              module,
              "routing_assignment_variable_bounds",
              ["number", "number", "number", "bigint", "number"],
              [modelHandle, group.kind, name, BigInt(index), boundsPointer]
            ) !== 1) throw new Error("Native Routing assignment has no captured variable bounds.");
            let view = new DataView(module.HEAPU8.buffer, boundsPointer, 16);
            assignmentVariables.push({ variable: { kind: group.kind, dimensionName: group.dimensionName, index }, min: view.getBigInt64(0, !0), max: view.getBigInt64(8, !0) });
          }
        });
      } finally {
        module._free(boundsPointer);
      }
      let resourceAssignments = [], resourceBounds = allocateWasm(module, 16);
      try {
        for (let group = 0; group < (message.resourceGroups?.length ?? 0); ++group) {
          let values = { mins: [], maxs: [] };
          for (let vehicle = 0; vehicle < message.numVehicles; ++vehicle) {
            if (await ccallNumber(
              module,
              "routing_assignment_resource_bounds",
              ["number", "number", "number", "number"],
              [modelHandle, group, vehicle, resourceBounds]
            ) !== 1) throw new Error("Native Routing assignment has no resource bounds.");
            let view = new DataView(module.HEAPU8.buffer, resourceBounds, 16);
            values.mins.push(view.getBigInt64(0, !0)), values.maxs.push(view.getBigInt64(8, !0));
          }
          resourceAssignments.push(values);
        }
      } finally {
        module._free(resourceBounds);
      }
      let breakAssignments = [], breakBounds = allocateWasm(module, 48);
      try {
        for (let index = 0; index < breakCount; ++index) {
          if (!await ccallNumber(module, "routing_assignment_break_bounds", ["number", "number", "number"], [modelHandle, index, breakBounds]))
            throw new Error("Routing assignment has no break interval bounds.");
          let bounds = new BigInt64Array(module.HEAPU8.buffer, breakBounds, 6);
          breakAssignments.push({ index, performedMin: bounds[0], performedMax: bounds[1], ...bounds[1] === 0n ? {} : {
            startMin: bounds[2],
            startMax: bounds[3],
            endMin: bounds[4],
            endMax: bounds[5]
          } });
        }
      } finally {
        module._free(breakBounds);
      }
      return {
        ...breakAssignments.length ? { breakAssignments } : {},
        status,
        objectiveValue: await ccallBigInt(module, "routing_assignment_objective_value", ["number"], [modelHandle]),
        nextValues,
        vehicleValues,
        starts,
        ends,
        dimensionCumulValues,
        assignmentVariables,
        ...resourceAssignments.length ? { resourceAssignments } : {},
        dimensionCumulMins: dimensionCumulValues,
        dimensionCumulMaxs
      };
    }, solution = await readSolution(), collectedSolutions = [], count = await ccallNumber(module, "routing_collected_solution_count", ["number"], [modelHandle]);
    for (let index = 0; index < count; ++index) {
      if (!await ccallNumber(module, "routing_select_collected_solution", ["number", "number"], [modelHandle, index]))
        throw new Error("Native Routing collected solution is unavailable.");
      collectedSolutions.push(await readSolution());
    }
    return { ...metadata, solution, collectedSolutions };
  } finally {
    for (let state2 of models) await deleteRoutingModel(module, state2);
  }
}

// lib/routing/direct_executor.ts
var DirectRoutingExecutor = class {
  constructor(loadModuleImpl = loadRoutingRuntime) {
    this.loadModuleImpl = loadModuleImpl;
    this.solver = "routing";
    this.nextRequestId = 1;
    this.activeJob = null;
  }
  async load() {
    await this.module();
  }
  terminate(_reason) {
  }
  execute(operation, options) {
    if (isSingleThreadedBrowser() && operation.interruptible)
      throw new Error("Native interruption requires COOP/COEP headers. Omit the signal/interrupter and use a solver time limit for header-free execution.");
    if (this.activeJob) throw new SolverExecutorBusyError(this.solver);
    let requestId = this.nextRequestId++, state2 = { cancelled: !1, nativeRunning: !1 };
    return this.activeJob = state2, {
      requestId,
      result: this.run(requestId, operation, options).finally(() => {
        this.activeJob === state2 && (this.activeJob = null);
      }),
      cancel: async () => {
        if (this.activeJob !== state2) return;
        state2.cancelled = !0;
        let module = await this.module();
        this.activeJob === state2 && state2.nativeRunning && operation.interruptible && this.interrupt(module);
      }
    };
  }
  interrupt(module) {
    let address = module.ccall("routing_interrupt_address", "number", [], []);
    Atomics.store(module.HEAPU8, address, 1);
  }
  module() {
    return this.loadModuleImpl();
  }
  async run(requestId, operation, options) {
    let createdAt = BigInt(Date.now());
    try {
      await options.onEvent(createSolverJobStatusEvent(
        this.solver,
        requestId,
        SolverJobState2.STARTING,
        createdAt
      ));
      let module = await this.module();
      await options.onEvent(createSolverJobStatusEvent(
        this.solver,
        requestId,
        SolverJobState2.RUNNING,
        createdAt,
        BigInt(Date.now())
      ));
      let pendingCallbacks = /* @__PURE__ */ new Set(), callbackFailure, result = await withWasmRuntimeLock(module, async () => {
        let registry = module.__ortoolsRoutingCallbacks ?? (module.__ortoolsRoutingCallbacks = { nextId: 1, sinks: /* @__PURE__ */ new Map() }), routes = operation.request.operations.some((value) => value.type === "addRouteConstraint") || operation.request.modelQuery?.kind === 27 /* ROUTING_MODEL_QUERY_FIRST_MATCHING_PICKUP_DELIVERY_SIBLING */;
        if (routes && !options.onCallback) throw new Error("Routing callback operations require a callback handler.");
        let callbackId = operation.request.solutionEvents || operation.request.searchEntryEvents || routes ? registry.nextId++ : 0, routeCallbacks = module.__ortoolsRoutingRouteCallbacks ?? (module.__ortoolsRoutingRouteCallbacks = /* @__PURE__ */ new Map());
        routes && routeCallbacks.set(callbackId, (bytes) => {
          if (callbackFailure) return 0;
          let pointer = 0;
          try {
            let reply = options.onCallback(bytes);
            if (!(reply.length === 1 && reply[0] === 0 || reply.length === 9 && reply[0] === 1))
              throw new Error("Invalid Routing route callback reply.");
            return pointer = allocateWasm(module, reply.length + 4), new DataView(module.HEAPU8.buffer).setUint32(pointer, reply.length, !0), module.HEAPU8.set(reply, pointer + 4), pointer;
          } catch (error) {
            return pointer && module._free(pointer), callbackFailure ?? (callbackFailure = { error }), 0;
          }
        }), (operation.request.solutionEvents || operation.request.searchEntryEvents) && registry.sinks.set(callbackId, (bytes) => {
          if (callbackFailure) return;
          let view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
          try {
            let pending = options.onEvent(bytes.length === 0 ? { type: "searchEntered" } : {
              type: "solution",
              objectiveValue: view.getBigInt64(0, !0),
              solutionCount: view.getBigInt64(8, !0),
              unchecked: view.getBigInt64(16, !0) !== 0n
            });
            trackPendingEvent(pendingCallbacks, pending, (error) => {
              callbackFailure ?? (callbackFailure = { error });
            });
          } catch (error) {
            callbackFailure ?? (callbackFailure = { error });
          }
        });
        let state2 = this.activeJob;
        if (!state2) throw new Error("Routing solve has no active job.");
        state2.nativeRunning = !0, state2.cancelled && operation.interruptible && this.interrupt(module);
        try {
          return await solveRoutingWithModule(module, operation.request, operation.interruptible, callbackId);
        } catch (error) {
          throw callbackFailure ? callbackFailure.error : error;
        } finally {
          state2.nativeRunning = !1, callbackId && registry.sinks.delete(callbackId), routeCallbacks.delete(callbackId);
        }
      });
      if (await Promise.all(pendingCallbacks), callbackFailure) throw callbackFailure.error;
      return await options.onEvent(createSolverJobStatusEvent(
        this.solver,
        requestId,
        SolverJobState2.SUCCEEDED,
        createdAt
      )), { type: "solve", ...result };
    } catch (error) {
      throw await options.onEvent(createSolverFailureEvent(
        this.solver,
        requestId,
        error instanceof Error ? error.message : String(error),
        SolverFailureKind2.INTERNAL,
        error instanceof Error ? error.stack ?? "" : ""
      )), await options.onEvent(createSolverJobStatusEvent(
        this.solver,
        requestId,
        SolverJobState2.FAILED,
        createdAt
      )), error;
    }
  }
};

// lib/routing/worker.ts
var modulePromise = null;
function loadRoutingWorkerRuntime() {
  return modulePromise ?? (modulePromise = loadRoutingRuntime());
}
async function sharedCancellation() {
  let module = await loadRoutingWorkerRuntime(), memory = module.HEAPU8.buffer;
  if (!(memory instanceof SharedArrayBuffer))
    throw new Error("Routing worker cancellation requires shared WASM memory.");
  let interruptAddress = module._routing_interrupt_address ?? module.routing_interrupt_address;
  if (typeof interruptAddress != "function")
    throw new Error("Routing interrupt address export unavailable.");
  return {
    memory,
    byteOffset: interruptAddress()
  };
}
installSolverWorker(
  self,
  new DirectRoutingExecutor(loadRoutingWorkerRuntime),
  routingProtocol,
  { cancellation: sharedCancellation }
);
