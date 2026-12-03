"use strict";

// Based on decode-uri-component 0.5.0. Kept CommonJS so query-string 7 can require it.
const token = "%[a-f0-9]{2}";
const multiMatcher = new RegExp(`(${token})+`, "gi");
const hexPair = /^[a-f\d]{2}$/i;

function parsePercentByte(input, position) {
  if (input.codePointAt(position) !== 37 || position + 3 > input.length) return undefined;
  const digits = input.slice(position + 1, position + 3);
  if (!hexPair.test(digits)) return undefined;
  return { byte: Number.parseInt(digits, 16), next: position + 3 };
}

function utf8SequenceLength(byte) {
  if (byte <= 0x7F) return 1;
  if (byte >= 0xC2 && byte <= 0xDF) return 2;
  if (byte >= 0xE0 && byte <= 0xEF) return 3;
  if (byte >= 0xF0 && byte <= 0xF4) return 4;
  return 0;
}

function isContinuationByte(byte) {
  return byte >= 0x80 && byte <= 0xBF;
}

function decode(input) {
  try {
    return decodeURIComponent(input);
  } catch {
    const output = [];
    let position = 0;

    while (position < input.length) {
      if (input.codePointAt(position) !== 37) {
        output.push(input.charAt(position));
        position += 1;
        continue;
      }

      const firstByte = parsePercentByte(input, position);
      if (!firstByte) {
        output.push(input.charAt(position));
        position += 1;
        continue;
      }

      const sequenceLength = utf8SequenceLength(firstByte.byte);
      if (sequenceLength === 0) {
        output.push(input.slice(position, position + 3));
        position += 3;
        continue;
      }

      let end = firstByte.next;
      let validSequence = true;
      for (let index = 1; index < sequenceLength; index += 1) {
        const nextByte = parsePercentByte(input, end);
        if (!nextByte || !isContinuationByte(nextByte.byte)) {
          validSequence = false;
          break;
        }
        end = nextByte.next;
      }

      if (validSequence) {
        const encodedSequence = input.slice(position, end);
        try {
          output.push(decodeURIComponent(encodedSequence));
          position = end;
          continue;
        } catch {
          // Fall through and emit the first byte literally.
        }
      }

      output.push(input.slice(position, position + 3));
      position += 3;
    }

    return output.join("");
  }
}

function customDecodeURIComponent(input) {
  return input.replace(multiMatcher, encodedSequence =>
    decode(encodedSequence).replace(/%FE%FF|%FF%FE|%C2/g, sequence =>
      sequence === "%C2" ? "\uFFFD" : "\uFFFD\uFFFD"
    )
  );
}

module.exports = function decodeUriComponent(encodedURI) {
  if (typeof encodedURI !== "string") {
    throw new TypeError(`Expected \`encodedURI\` to be of type \`string\`, got \`${typeof encodedURI}\``);
  }

  try {
    return decodeURIComponent(encodedURI);
  } catch {
    return customDecodeURIComponent(encodedURI);
  }
};
