import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = new URL('../', import.meta.url)
const movie = readFileSync(new URL('public/tutor/panda-teacher.mp4', root))
const poster = readFileSync(new URL('public/tutor/panda-teacher-poster.jpg', root))
const sha256 = (data) => createHash('sha256').update(data).digest('hex')

function boxes(buffer, start = 0, end = buffer.length) {
  const result = []
  for (let offset = start; offset < end;) {
    assert.ok(offset + 8 <= end, 'MP4 box header is complete')
    let size = buffer.readUInt32BE(offset)
    const type = buffer.toString('ascii', offset + 4, offset + 8)
    const headerSize = size === 1 ? 16 : 8
    if (size === 1) size = Number(buffer.readBigUInt64BE(offset + 8))
    if (size === 0) size = end - offset
    assert.ok(size >= headerSize && offset + size <= end, `Valid ${type} box`)
    result.push({ type, offset, data: offset + headerSize, end: offset + size })
    offset += size
  }
  return result
}

function child(parent, type) {
  const box = boxes(movie, parent.data, parent.end).find((item) => item.type === type)
  assert.ok(box, `${type} exists`)
  return box
}

const top = boxes(movie)
assert.equal(top[0].type, 'ftyp', 'Browser MP4 has a file-type box')
const moov = top.find((box) => box.type === 'moov')
const mdat = top.find((box) => box.type === 'mdat')
assert.ok(moov && mdat && moov.offset < mdat.offset, 'Metadata precedes media for progressive playback')
assert.equal(sha256(movie.subarray(mdat.data, mdat.end)), 'cf3506a66dbd01dd1763d58947b1544afbfe2f1db13631a5e8d17b38004d4fcd', 'Original video packets are unchanged')

const tracks = boxes(movie, moov.data, moov.end).filter((box) => box.type === 'trak')
assert.equal(tracks.length, 1, 'Derived visual asset does not include source audio')
const tkhd = child(tracks[0], 'tkhd')
assert.equal(movie.readUInt32BE(tkhd.end - 8) / 65536, 576, 'Original width retained')
assert.equal(movie.readUInt32BE(tkhd.end - 4) / 65536, 640, 'Original height retained')
const mdia = child(tracks[0], 'mdia')
const hdlr = child(mdia, 'hdlr')
assert.equal(movie.toString('ascii', hdlr.data + 8, hdlr.data + 12), 'vide')
const mdhd = child(mdia, 'mdhd')
assert.equal(movie[mdhd.data], 0, 'Known media header version')
const timescale = movie.readUInt32BE(mdhd.data + 12)
const duration = movie.readUInt32BE(mdhd.data + 16)
assert.equal(duration / timescale, 598.2, 'Entire source duration retained')
const stbl = child(child(mdia, 'minf'), 'stbl')
const stsd = child(stbl, 'stsd')
assert.equal(movie.toString('ascii', stsd.data + 12, stsd.data + 16), 'avc1', 'Browser H.264 video')
const stsz = child(stbl, 'stsz')
assert.equal(movie.readUInt32BE(stsz.data + 8), 17946, 'All source frames retained')

// JPEG SOF markers carry image dimensions without a graphics dependency.
assert.equal(poster.readUInt16BE(0), 0xffd8, 'Poster is a real JPEG')
let dimensions
for (let offset = 2; offset + 4 < poster.length;) {
  assert.equal(poster[offset], 0xff, 'Valid JPEG marker')
  const marker = poster[offset + 1]
  const length = poster.readUInt16BE(offset + 2)
  if ([0xc0, 0xc1, 0xc2].includes(marker)) {
    dimensions = [poster.readUInt16BE(offset + 7), poster.readUInt16BE(offset + 5)]
    break
  }
  offset += 2 + length
}
assert.deepEqual(dimensions, [576, 640], 'Actual source frame poster keeps full composition')

const source = fileURLToPath(new URL('video.MOV', root))
if (existsSync(source)) {
  assert.equal(sha256(readFileSync(source)), '12902c77ca3ddb9b6cc03dbc84c4d25fef0c8939a829a1d566b640616d885fcc', 'Original MOV remains untouched')
}
console.log('Speaking teacher media: original pixels, MP4 compatibility, complete duration, poster, and fast-start checks passed')
