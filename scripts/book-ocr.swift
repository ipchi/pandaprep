import Foundation
import Vision
import ImageIO

struct Word: Codable { let text: String; let x: Double; let y: Double; let width: Double; let height: Double }
guard CommandLine.arguments.count == 2 else { fputs("No image\n", stderr); exit(1) }
let source: CGImageSource?
if CommandLine.arguments[1] == "--stdin" { source = CGImageSourceCreateWithData(FileHandle.standardInput.readDataToEndOfFile() as CFData, nil) }
else { source = CGImageSourceCreateWithURL(URL(fileURLWithPath: CommandLine.arguments[1]) as CFURL, nil) }
guard let imageSource = source, let image = CGImageSourceCreateImageAtIndex(imageSource, 0, nil) else { fputs("Cannot open image\n", stderr); exit(1) }
let request = VNRecognizeTextRequest()
request.recognitionLevel = .accurate
request.recognitionLanguages = ["en-US"]
request.usesLanguageCorrection = false
let handler = VNImageRequestHandler(cgImage: image, options: [:])
do {
 try handler.perform([request])
 var words = [Word]()
 for observation in request.results ?? [] {
  guard let candidate = observation.topCandidates(1).first else { continue }
  let text = candidate.string
  let regex = try NSRegularExpression(pattern: "\\S+")
  for found in regex.matches(in: text, range: NSRange(text.startIndex..., in: text)) {
   guard let match = Range(found.range, in: text) else { continue }
   guard let box = try? candidate.boundingBox(for: match) else { continue }
   let rect = box.boundingBox
   words.append(Word(text: String(text[match]), x: Double(rect.minX), y: Double(1 - rect.maxY), width: Double(rect.width), height: Double(rect.height)))
  }
 }
 let data = try JSONEncoder().encode(words)
 FileHandle.standardOutput.write(data)
} catch { fputs("OCR failed\n", stderr); exit(1) }
