import AVFoundation
import Foundation
let base=URL(fileURLWithPath:FileManager.default.currentDirectoryPath).appendingPathComponent("dev/titan")
let film=AVURLAsset(url:base.appendingPathComponent("tour/run.mp4"))
let comp=AVMutableComposition()
let track=comp.addMutableTrack(withMediaType:.video,preferredTrackID:kCMPersistentTrackID_Invalid)!
let input=film.tracks(withMediaType:.video)[0]
let cuts:[(Double,Double)]=[(0.21,3.66),(7.11,9.35),(13.2,19.89),(29.08,32.78),(39.45,42.42),(53.28,55.53),(58.83,61.39),(70.62,72.9),(86.15,89.62),(97.6,101.34),(119.52,121.46),(127.53,132.85)]
for (a,b) in cuts {
 let interval=CMTimeRange(start:CMTime(seconds:a,preferredTimescale:600),end:CMTime(seconds:b,preferredTimescale:600))
 try track.insertTimeRange(interval,of:input,at:comp.duration)
}
let path=base.appendingPathComponent("release/天外天短片.mp4")
let encoder=AVAssetExportSession(asset:comp,presetName:AVAssetExportPreset1920x1080)!
encoder.outputURL=path
encoder.outputFileType = .mp4
encoder.shouldOptimizeForNetworkUse=true
let done=DispatchSemaphore(value:0)
encoder.exportAsynchronously {
 if encoder.status == .completed {print("OK",comp.duration.seconds)}else{print("FAIL",String(describing:encoder.error))}
 done.signal()
}
done.wait()
