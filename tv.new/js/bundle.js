window.LP_APP_VERSION = '2.41';
//---------------------------------------------------------------------
//
// QR Code Generator for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//  http://www.opensource.org/licenses/mit-license.php
//
// The word 'QR Code' is registered trademark of
// DENSO WAVE INCORPORATED
//  http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------

var qrcode = function() {

  //---------------------------------------------------------------------
  // qrcode
  //---------------------------------------------------------------------

  /**
   * qrcode
   * @param typeNumber 1 to 40
   * @param errorCorrectionLevel 'L','M','Q','H'
   */
  var qrcode = function(typeNumber, errorCorrectionLevel) {

    var PAD0 = 0xEC;
    var PAD1 = 0x11;

    var _typeNumber = typeNumber;
    var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
    var _modules = null;
    var _moduleCount = 0;
    var _dataCache = null;
    var _dataList = [];

    var _this = {};

    var makeImpl = function(test, maskPattern) {

      _moduleCount = _typeNumber * 4 + 17;
      _modules = function(moduleCount) {
        var modules = new Array(moduleCount);
        for (var row = 0; row < moduleCount; row += 1) {
          modules[row] = new Array(moduleCount);
          for (var col = 0; col < moduleCount; col += 1) {
            modules[row][col] = null;
          }
        }
        return modules;
      }(_moduleCount);

      setupPositionProbePattern(0, 0);
      setupPositionProbePattern(_moduleCount - 7, 0);
      setupPositionProbePattern(0, _moduleCount - 7);
      setupPositionAdjustPattern();
      setupTimingPattern();
      setupTypeInfo(test, maskPattern);

      if (_typeNumber >= 7) {
        setupTypeNumber(test);
      }

      if (_dataCache == null) {
        _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
      }

      mapData(_dataCache, maskPattern);
    };

    var setupPositionProbePattern = function(row, col) {

      for (var r = -1; r <= 7; r += 1) {

        if (row + r <= -1 || _moduleCount <= row + r) continue;

        for (var c = -1; c <= 7; c += 1) {

          if (col + c <= -1 || _moduleCount <= col + c) continue;

          if ( (0 <= r && r <= 6 && (c == 0 || c == 6) )
              || (0 <= c && c <= 6 && (r == 0 || r == 6) )
              || (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
            _modules[row + r][col + c] = true;
          } else {
            _modules[row + r][col + c] = false;
          }
        }
      }
    };

    var getBestMaskPattern = function() {

      var minLostPoint = 0;
      var pattern = 0;

      for (var i = 0; i < 8; i += 1) {

        makeImpl(true, i);

        var lostPoint = QRUtil.getLostPoint(_this);

        if (i == 0 || minLostPoint > lostPoint) {
          minLostPoint = lostPoint;
          pattern = i;
        }
      }

      return pattern;
    };

    var setupTimingPattern = function() {

      for (var r = 8; r < _moduleCount - 8; r += 1) {
        if (_modules[r][6] != null) {
          continue;
        }
        _modules[r][6] = (r % 2 == 0);
      }

      for (var c = 8; c < _moduleCount - 8; c += 1) {
        if (_modules[6][c] != null) {
          continue;
        }
        _modules[6][c] = (c % 2 == 0);
      }
    };

    var setupPositionAdjustPattern = function() {

      var pos = QRUtil.getPatternPosition(_typeNumber);

      for (var i = 0; i < pos.length; i += 1) {

        for (var j = 0; j < pos.length; j += 1) {

          var row = pos[i];
          var col = pos[j];

          if (_modules[row][col] != null) {
            continue;
          }

          for (var r = -2; r <= 2; r += 1) {

            for (var c = -2; c <= 2; c += 1) {

              if (r == -2 || r == 2 || c == -2 || c == 2
                  || (r == 0 && c == 0) ) {
                _modules[row + r][col + c] = true;
              } else {
                _modules[row + r][col + c] = false;
              }
            }
          }
        }
      }
    };

    var setupTypeNumber = function(test) {

      var bits = QRUtil.getBCHTypeNumber(_typeNumber);

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
      }

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
      }
    };

    var setupTypeInfo = function(test, maskPattern) {

      var data = (_errorCorrectionLevel << 3) | maskPattern;
      var bits = QRUtil.getBCHTypeInfo(data);

      // vertical
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 6) {
          _modules[i][8] = mod;
        } else if (i < 8) {
          _modules[i + 1][8] = mod;
        } else {
          _modules[_moduleCount - 15 + i][8] = mod;
        }
      }

      // horizontal
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 8) {
          _modules[8][_moduleCount - i - 1] = mod;
        } else if (i < 9) {
          _modules[8][15 - i - 1 + 1] = mod;
        } else {
          _modules[8][15 - i - 1] = mod;
        }
      }

      // fixed module
      _modules[_moduleCount - 8][8] = (!test);
    };

    var mapData = function(data, maskPattern) {

      var inc = -1;
      var row = _moduleCount - 1;
      var bitIndex = 7;
      var byteIndex = 0;
      var maskFunc = QRUtil.getMaskFunction(maskPattern);

      for (var col = _moduleCount - 1; col > 0; col -= 2) {

        if (col == 6) col -= 1;

        while (true) {

          for (var c = 0; c < 2; c += 1) {

            if (_modules[row][col - c] == null) {

              var dark = false;

              if (byteIndex < data.length) {
                dark = ( ( (data[byteIndex] >>> bitIndex) & 1) == 1);
              }

              var mask = maskFunc(row, col - c);

              if (mask) {
                dark = !dark;
              }

              _modules[row][col - c] = dark;
              bitIndex -= 1;

              if (bitIndex == -1) {
                byteIndex += 1;
                bitIndex = 7;
              }
            }
          }

          row += inc;

          if (row < 0 || _moduleCount <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    };

    var createBytes = function(buffer, rsBlocks) {

      var offset = 0;

      var maxDcCount = 0;
      var maxEcCount = 0;

      var dcdata = new Array(rsBlocks.length);
      var ecdata = new Array(rsBlocks.length);

      for (var r = 0; r < rsBlocks.length; r += 1) {

        var dcCount = rsBlocks[r].dataCount;
        var ecCount = rsBlocks[r].totalCount - dcCount;

        maxDcCount = Math.max(maxDcCount, dcCount);
        maxEcCount = Math.max(maxEcCount, ecCount);

        dcdata[r] = new Array(dcCount);

        for (var i = 0; i < dcdata[r].length; i += 1) {
          dcdata[r][i] = 0xff & buffer.getBuffer()[i + offset];
        }
        offset += dcCount;

        var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
        var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);

        var modPoly = rawPoly.mod(rsPoly);
        ecdata[r] = new Array(rsPoly.getLength() - 1);
        for (var i = 0; i < ecdata[r].length; i += 1) {
          var modIndex = i + modPoly.getLength() - ecdata[r].length;
          ecdata[r][i] = (modIndex >= 0)? modPoly.getAt(modIndex) : 0;
        }
      }

      var totalCodeCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalCodeCount += rsBlocks[i].totalCount;
      }

      var data = new Array(totalCodeCount);
      var index = 0;

      for (var i = 0; i < maxDcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < dcdata[r].length) {
            data[index] = dcdata[r][i];
            index += 1;
          }
        }
      }

      for (var i = 0; i < maxEcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < ecdata[r].length) {
            data[index] = ecdata[r][i];
            index += 1;
          }
        }
      }

      return data;
    };

    var createData = function(typeNumber, errorCorrectionLevel, dataList) {

      var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectionLevel);

      var buffer = qrBitBuffer();

      for (var i = 0; i < dataList.length; i += 1) {
        var data = dataList[i];
        buffer.put(data.getMode(), 4);
        buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
        data.write(buffer);
      }

      // calc num max data.
      var totalDataCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalDataCount += rsBlocks[i].dataCount;
      }

      if (buffer.getLengthInBits() > totalDataCount * 8) {
        throw 'code length overflow. ('
          + buffer.getLengthInBits()
          + '>'
          + totalDataCount * 8
          + ')';
      }

      // end code
      if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
        buffer.put(0, 4);
      }

      // padding
      while (buffer.getLengthInBits() % 8 != 0) {
        buffer.putBit(false);
      }

      // padding
      while (true) {

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD0, 8);

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD1, 8);
      }

      return createBytes(buffer, rsBlocks);
    };

    _this.addData = function(data, mode) {

      mode = mode || 'Byte';

      var newData = null;

      switch(mode) {
      case 'Numeric' :
        newData = qrNumber(data);
        break;
      case 'Alphanumeric' :
        newData = qrAlphaNum(data);
        break;
      case 'Byte' :
        newData = qr8BitByte(data);
        break;
      case 'Kanji' :
        newData = qrKanji(data);
        break;
      default :
        throw 'mode:' + mode;
      }

      _dataList.push(newData);
      _dataCache = null;
    };

    _this.isDark = function(row, col) {
      if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
        throw row + ',' + col;
      }
      return _modules[row][col];
    };

    _this.getModuleCount = function() {
      return _moduleCount;
    };

    _this.make = function() {
      if (_typeNumber < 1) {
        var typeNumber = 1;

        for (; typeNumber < 40; typeNumber++) {
          var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, _errorCorrectionLevel);
          var buffer = qrBitBuffer();

          for (var i = 0; i < _dataList.length; i++) {
            var data = _dataList[i];
            buffer.put(data.getMode(), 4);
            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
            data.write(buffer);
          }

          var totalDataCount = 0;
          for (var i = 0; i < rsBlocks.length; i++) {
            totalDataCount += rsBlocks[i].dataCount;
          }

          if (buffer.getLengthInBits() <= totalDataCount * 8) {
            break;
          }
        }

        _typeNumber = typeNumber;
      }

      makeImpl(false, getBestMaskPattern() );
    };

    _this.createTableTag = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var qrHtml = '';

      qrHtml += '<table style="';
      qrHtml += ' border-width: 0px; border-style: none;';
      qrHtml += ' border-collapse: collapse;';
      qrHtml += ' padding: 0px; margin: ' + margin + 'px;';
      qrHtml += '">';
      qrHtml += '<tbody>';

      for (var r = 0; r < _this.getModuleCount(); r += 1) {

        qrHtml += '<tr>';

        for (var c = 0; c < _this.getModuleCount(); c += 1) {
          qrHtml += '<td style="';
          qrHtml += ' border-width: 0px; border-style: none;';
          qrHtml += ' border-collapse: collapse;';
          qrHtml += ' padding: 0px; margin: 0px;';
          qrHtml += ' width: ' + cellSize + 'px;';
          qrHtml += ' height: ' + cellSize + 'px;';
          qrHtml += ' background-color: ';
          qrHtml += _this.isDark(r, c)? '#000000' : '#ffffff';
          qrHtml += ';';
          qrHtml += '"/>';
        }

        qrHtml += '</tr>';
      }

      qrHtml += '</tbody>';
      qrHtml += '</table>';

      return qrHtml;
    };

    _this.createSvgTag = function(cellSize, margin, alt, title) {

      var opts = {};
      if (typeof arguments[0] == 'object') {
        // Called by options.
        opts = arguments[0];
        // overwrite cellSize and margin.
        cellSize = opts.cellSize;
        margin = opts.margin;
        alt = opts.alt;
        title = opts.title;
      }

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      // Compose alt property surrogate
      alt = (typeof alt === 'string') ? {text: alt} : alt || {};
      alt.text = alt.text || null;
      alt.id = (alt.text) ? alt.id || 'qrcode-description' : null;

      // Compose title property surrogate
      title = (typeof title === 'string') ? {text: title} : title || {};
      title.text = title.text || null;
      title.id = (title.text) ? title.id || 'qrcode-title' : null;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var c, mc, r, mr, qrSvg='', rect;

      rect = 'l' + cellSize + ',0 0,' + cellSize +
        ' -' + cellSize + ',0 0,-' + cellSize + 'z ';

      qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
      qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : '';
      qrSvg += ' viewBox="0 0 ' + size + ' ' + size + '" ';
      qrSvg += ' preserveAspectRatio="xMinYMin meet"';
      qrSvg += (title.text || alt.text) ? ' role="img" aria-labelledby="' +
          escapeXml([title.id, alt.id].join(' ').trim() ) + '"' : '';
      qrSvg += '>';
      qrSvg += (title.text) ? '<title id="' + escapeXml(title.id) + '">' +
          escapeXml(title.text) + '</title>' : '';
      qrSvg += (alt.text) ? '<description id="' + escapeXml(alt.id) + '">' +
          escapeXml(alt.text) + '</description>' : '';
      qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
      qrSvg += '<path d="';

      for (r = 0; r < _this.getModuleCount(); r += 1) {
        mr = r * cellSize + margin;
        for (c = 0; c < _this.getModuleCount(); c += 1) {
          if (_this.isDark(r, c) ) {
            mc = c*cellSize+margin;
            qrSvg += 'M' + mc + ',' + mr + rect;
          }
        }
      }

      qrSvg += '" stroke="transparent" fill="black"/>';
      qrSvg += '</svg>';

      return qrSvg;
    };

    _this.createDataURL = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      return createDataURL(size, size, function(x, y) {
        if (min <= x && x < max && min <= y && y < max) {
          var c = Math.floor( (x - min) / cellSize);
          var r = Math.floor( (y - min) / cellSize);
          return _this.isDark(r, c)? 0 : 1;
        } else {
          return 1;
        }
      } );
    };

    _this.createImgTag = function(cellSize, margin, alt) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;

      var img = '';
      img += '<img';
      img += '\u0020src="';
      img += _this.createDataURL(cellSize, margin);
      img += '"';
      img += '\u0020width="';
      img += size;
      img += '"';
      img += '\u0020height="';
      img += size;
      img += '"';
      if (alt) {
        img += '\u0020alt="';
        img += escapeXml(alt);
        img += '"';
      }
      img += '/>';

      return img;
    };

    var escapeXml = function(s) {
      var escaped = '';
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charAt(i);
        switch(c) {
        case '<': escaped += '&lt;'; break;
        case '>': escaped += '&gt;'; break;
        case '&': escaped += '&amp;'; break;
        case '"': escaped += '&quot;'; break;
        default : escaped += c; break;
        }
      }
      return escaped;
    };

    var _createHalfASCII = function(margin) {
      var cellSize = 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r1, r2, p;

      var blocks = {
        '██': '█',
        '█ ': '▀',
        ' █': '▄',
        '  ': ' '
      };

      var blocksLastLineNoMargin = {
        '██': '▀',
        '█ ': '▀',
        ' █': ' ',
        '  ': ' '
      };

      var ascii = '';
      for (y = 0; y < size; y += 2) {
        r1 = Math.floor((y - min) / cellSize);
        r2 = Math.floor((y + 1 - min) / cellSize);
        for (x = 0; x < size; x += 1) {
          p = '█';

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
            p = ' ';
          }

          if (min <= x && x < max && min <= y+1 && y+1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
            p += ' ';
          }
          else {
            p += '█';
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          ascii += (margin < 1 && y+1 >= max) ? blocksLastLineNoMargin[p] : blocks[p];
        }

        ascii += '\n';
      }

      if (size % 2 && margin > 0) {
        return ascii.substring(0, ascii.length - size - 1) + Array(size+1).join('▀');
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.createASCII = function(cellSize, margin) {
      cellSize = cellSize || 1;

      if (cellSize < 2) {
        return _createHalfASCII(margin);
      }

      cellSize -= 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r, p;

      var white = Array(cellSize+1).join('██');
      var black = Array(cellSize+1).join('  ');

      var ascii = '';
      var line = '';
      for (y = 0; y < size; y += 1) {
        r = Math.floor( (y - min) / cellSize);
        line = '';
        for (x = 0; x < size; x += 1) {
          p = 1;

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
            p = 0;
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          line += p ? white : black;
        }

        for (r = 0; r < cellSize; r += 1) {
          ascii += line + '\n';
        }
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.renderTo2dContext = function(context, cellSize) {
      cellSize = cellSize || 2;
      var length = _this.getModuleCount();
      for (var row = 0; row < length; row++) {
        for (var col = 0; col < length; col++) {
          context.fillStyle = _this.isDark(row, col) ? 'black' : 'white';
          context.fillRect(row * cellSize, col * cellSize, cellSize, cellSize);
        }
      }
    }

    return _this;
  };

  //---------------------------------------------------------------------
  // qrcode.stringToBytes
  //---------------------------------------------------------------------

  qrcode.stringToBytesFuncs = {
    'default' : function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        bytes.push(c & 0xff);
      }
      return bytes;
    }
  };

  qrcode.stringToBytes = qrcode.stringToBytesFuncs['default'];

  //---------------------------------------------------------------------
  // qrcode.createStringToBytes
  //---------------------------------------------------------------------

  /**
   * @param unicodeData base64 string of byte array.
   * [16bit Unicode],[16bit Bytes], ...
   * @param numChars
   */
  qrcode.createStringToBytes = function(unicodeData, numChars) {

    // create conversion map.

    var unicodeMap = function() {

      var bin = base64DecodeInputStream(unicodeData);
      var read = function() {
        var b = bin.read();
        if (b == -1) throw 'eof';
        return b;
      };

      var count = 0;
      var unicodeMap = {};
      while (true) {
        var b0 = bin.read();
        if (b0 == -1) break;
        var b1 = read();
        var b2 = read();
        var b3 = read();
        var k = String.fromCharCode( (b0 << 8) | b1);
        var v = (b2 << 8) | b3;
        unicodeMap[k] = v;
        count += 1;
      }
      if (count != numChars) {
        throw count + ' != ' + numChars;
      }

      return unicodeMap;
    }();

    var unknownChar = '?'.charCodeAt(0);

    return function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        if (c < 128) {
          bytes.push(c);
        } else {
          var b = unicodeMap[s.charAt(i)];
          if (typeof b == 'number') {
            if ( (b & 0xff) == b) {
              // 1byte
              bytes.push(b);
            } else {
              // 2bytes
              bytes.push(b >>> 8);
              bytes.push(b & 0xff);
            }
          } else {
            bytes.push(unknownChar);
          }
        }
      }
      return bytes;
    };
  };

  //---------------------------------------------------------------------
  // QRMode
  //---------------------------------------------------------------------

  var QRMode = {
    MODE_NUMBER :    1 << 0,
    MODE_ALPHA_NUM : 1 << 1,
    MODE_8BIT_BYTE : 1 << 2,
    MODE_KANJI :     1 << 3
  };

  //---------------------------------------------------------------------
  // QRErrorCorrectionLevel
  //---------------------------------------------------------------------

  var QRErrorCorrectionLevel = {
    L : 1,
    M : 0,
    Q : 3,
    H : 2
  };

  //---------------------------------------------------------------------
  // QRMaskPattern
  //---------------------------------------------------------------------

  var QRMaskPattern = {
    PATTERN000 : 0,
    PATTERN001 : 1,
    PATTERN010 : 2,
    PATTERN011 : 3,
    PATTERN100 : 4,
    PATTERN101 : 5,
    PATTERN110 : 6,
    PATTERN111 : 7
  };

  //---------------------------------------------------------------------
  // QRUtil
  //---------------------------------------------------------------------

  var QRUtil = function() {

    var PATTERN_POSITION_TABLE = [
      [],
      [6, 18],
      [6, 22],
      [6, 26],
      [6, 30],
      [6, 34],
      [6, 22, 38],
      [6, 24, 42],
      [6, 26, 46],
      [6, 28, 50],
      [6, 30, 54],
      [6, 32, 58],
      [6, 34, 62],
      [6, 26, 46, 66],
      [6, 26, 48, 70],
      [6, 26, 50, 74],
      [6, 30, 54, 78],
      [6, 30, 56, 82],
      [6, 30, 58, 86],
      [6, 34, 62, 90],
      [6, 28, 50, 72, 94],
      [6, 26, 50, 74, 98],
      [6, 30, 54, 78, 102],
      [6, 28, 54, 80, 106],
      [6, 32, 58, 84, 110],
      [6, 30, 58, 86, 114],
      [6, 34, 62, 90, 118],
      [6, 26, 50, 74, 98, 122],
      [6, 30, 54, 78, 102, 126],
      [6, 26, 52, 78, 104, 130],
      [6, 30, 56, 82, 108, 134],
      [6, 34, 60, 86, 112, 138],
      [6, 30, 58, 86, 114, 142],
      [6, 34, 62, 90, 118, 146],
      [6, 30, 54, 78, 102, 126, 150],
      [6, 24, 50, 76, 102, 128, 154],
      [6, 28, 54, 80, 106, 132, 158],
      [6, 32, 58, 84, 110, 136, 162],
      [6, 26, 54, 82, 110, 138, 166],
      [6, 30, 58, 86, 114, 142, 170]
    ];
    var G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0);
    var G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0);
    var G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);

    var _this = {};

    var getBCHDigit = function(data) {
      var digit = 0;
      while (data != 0) {
        digit += 1;
        data >>>= 1;
      }
      return digit;
    };

    _this.getBCHTypeInfo = function(data) {
      var d = data << 10;
      while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
        d ^= (G15 << (getBCHDigit(d) - getBCHDigit(G15) ) );
      }
      return ( (data << 10) | d) ^ G15_MASK;
    };

    _this.getBCHTypeNumber = function(data) {
      var d = data << 12;
      while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
        d ^= (G18 << (getBCHDigit(d) - getBCHDigit(G18) ) );
      }
      return (data << 12) | d;
    };

    _this.getPatternPosition = function(typeNumber) {
      return PATTERN_POSITION_TABLE[typeNumber - 1];
    };

    _this.getMaskFunction = function(maskPattern) {

      switch (maskPattern) {

      case QRMaskPattern.PATTERN000 :
        return function(i, j) { return (i + j) % 2 == 0; };
      case QRMaskPattern.PATTERN001 :
        return function(i, j) { return i % 2 == 0; };
      case QRMaskPattern.PATTERN010 :
        return function(i, j) { return j % 3 == 0; };
      case QRMaskPattern.PATTERN011 :
        return function(i, j) { return (i + j) % 3 == 0; };
      case QRMaskPattern.PATTERN100 :
        return function(i, j) { return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 == 0; };
      case QRMaskPattern.PATTERN101 :
        return function(i, j) { return (i * j) % 2 + (i * j) % 3 == 0; };
      case QRMaskPattern.PATTERN110 :
        return function(i, j) { return ( (i * j) % 2 + (i * j) % 3) % 2 == 0; };
      case QRMaskPattern.PATTERN111 :
        return function(i, j) { return ( (i * j) % 3 + (i + j) % 2) % 2 == 0; };

      default :
        throw 'bad maskPattern:' + maskPattern;
      }
    };

    _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
      var a = qrPolynomial([1], 0);
      for (var i = 0; i < errorCorrectLength; i += 1) {
        a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0) );
      }
      return a;
    };

    _this.getLengthInBits = function(mode, type) {

      if (1 <= type && type < 10) {

        // 1 - 9

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 10;
        case QRMode.MODE_ALPHA_NUM : return 9;
        case QRMode.MODE_8BIT_BYTE : return 8;
        case QRMode.MODE_KANJI     : return 8;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 27) {

        // 10 - 26

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 12;
        case QRMode.MODE_ALPHA_NUM : return 11;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 10;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 41) {

        // 27 - 40

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 14;
        case QRMode.MODE_ALPHA_NUM : return 13;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 12;
        default :
          throw 'mode:' + mode;
        }

      } else {
        throw 'type:' + type;
      }
    };

    _this.getLostPoint = function(qrcode) {

      var moduleCount = qrcode.getModuleCount();

      var lostPoint = 0;

      // LEVEL1

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount; col += 1) {

          var sameCount = 0;
          var dark = qrcode.isDark(row, col);

          for (var r = -1; r <= 1; r += 1) {

            if (row + r < 0 || moduleCount <= row + r) {
              continue;
            }

            for (var c = -1; c <= 1; c += 1) {

              if (col + c < 0 || moduleCount <= col + c) {
                continue;
              }

              if (r == 0 && c == 0) {
                continue;
              }

              if (dark == qrcode.isDark(row + r, col + c) ) {
                sameCount += 1;
              }
            }
          }

          if (sameCount > 5) {
            lostPoint += (3 + sameCount - 5);
          }
        }
      };

      // LEVEL2

      for (var row = 0; row < moduleCount - 1; row += 1) {
        for (var col = 0; col < moduleCount - 1; col += 1) {
          var count = 0;
          if (qrcode.isDark(row, col) ) count += 1;
          if (qrcode.isDark(row + 1, col) ) count += 1;
          if (qrcode.isDark(row, col + 1) ) count += 1;
          if (qrcode.isDark(row + 1, col + 1) ) count += 1;
          if (count == 0 || count == 4) {
            lostPoint += 3;
          }
        }
      }

      // LEVEL3

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount - 6; col += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row, col + 1)
              &&  qrcode.isDark(row, col + 2)
              &&  qrcode.isDark(row, col + 3)
              &&  qrcode.isDark(row, col + 4)
              && !qrcode.isDark(row, col + 5)
              &&  qrcode.isDark(row, col + 6) ) {
            lostPoint += 40;
          }
        }
      }

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount - 6; row += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row + 1, col)
              &&  qrcode.isDark(row + 2, col)
              &&  qrcode.isDark(row + 3, col)
              &&  qrcode.isDark(row + 4, col)
              && !qrcode.isDark(row + 5, col)
              &&  qrcode.isDark(row + 6, col) ) {
            lostPoint += 40;
          }
        }
      }

      // LEVEL4

      var darkCount = 0;

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount; row += 1) {
          if (qrcode.isDark(row, col) ) {
            darkCount += 1;
          }
        }
      }

      var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
      lostPoint += ratio * 10;

      return lostPoint;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // QRMath
  //---------------------------------------------------------------------

  var QRMath = function() {

    var EXP_TABLE = new Array(256);
    var LOG_TABLE = new Array(256);

    // initialize tables
    for (var i = 0; i < 8; i += 1) {
      EXP_TABLE[i] = 1 << i;
    }
    for (var i = 8; i < 256; i += 1) {
      EXP_TABLE[i] = EXP_TABLE[i - 4]
        ^ EXP_TABLE[i - 5]
        ^ EXP_TABLE[i - 6]
        ^ EXP_TABLE[i - 8];
    }
    for (var i = 0; i < 255; i += 1) {
      LOG_TABLE[EXP_TABLE[i] ] = i;
    }

    var _this = {};

    _this.glog = function(n) {

      if (n < 1) {
        throw 'glog(' + n + ')';
      }

      return LOG_TABLE[n];
    };

    _this.gexp = function(n) {

      while (n < 0) {
        n += 255;
      }

      while (n >= 256) {
        n -= 255;
      }

      return EXP_TABLE[n];
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrPolynomial
  //---------------------------------------------------------------------

  function qrPolynomial(num, shift) {

    if (typeof num.length == 'undefined') {
      throw num.length + '/' + shift;
    }

    var _num = function() {
      var offset = 0;
      while (offset < num.length && num[offset] == 0) {
        offset += 1;
      }
      var _num = new Array(num.length - offset + shift);
      for (var i = 0; i < num.length - offset; i += 1) {
        _num[i] = num[i + offset];
      }
      return _num;
    }();

    var _this = {};

    _this.getAt = function(index) {
      return _num[index];
    };

    _this.getLength = function() {
      return _num.length;
    };

    _this.multiply = function(e) {

      var num = new Array(_this.getLength() + e.getLength() - 1);

      for (var i = 0; i < _this.getLength(); i += 1) {
        for (var j = 0; j < e.getLength(); j += 1) {
          num[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i) ) + QRMath.glog(e.getAt(j) ) );
        }
      }

      return qrPolynomial(num, 0);
    };

    _this.mod = function(e) {

      if (_this.getLength() - e.getLength() < 0) {
        return _this;
      }

      var ratio = QRMath.glog(_this.getAt(0) ) - QRMath.glog(e.getAt(0) );

      var num = new Array(_this.getLength() );
      for (var i = 0; i < _this.getLength(); i += 1) {
        num[i] = _this.getAt(i);
      }

      for (var i = 0; i < e.getLength(); i += 1) {
        num[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i) ) + ratio);
      }

      // recursive call
      return qrPolynomial(num, 0).mod(e);
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // QRRSBlock
  //---------------------------------------------------------------------

  var QRRSBlock = function() {

    var RS_BLOCK_TABLE = [

      // L
      // M
      // Q
      // H

      // 1
      [1, 26, 19],
      [1, 26, 16],
      [1, 26, 13],
      [1, 26, 9],

      // 2
      [1, 44, 34],
      [1, 44, 28],
      [1, 44, 22],
      [1, 44, 16],

      // 3
      [1, 70, 55],
      [1, 70, 44],
      [2, 35, 17],
      [2, 35, 13],

      // 4
      [1, 100, 80],
      [2, 50, 32],
      [2, 50, 24],
      [4, 25, 9],

      // 5
      [1, 134, 108],
      [2, 67, 43],
      [2, 33, 15, 2, 34, 16],
      [2, 33, 11, 2, 34, 12],

      // 6
      [2, 86, 68],
      [4, 43, 27],
      [4, 43, 19],
      [4, 43, 15],

      // 7
      [2, 98, 78],
      [4, 49, 31],
      [2, 32, 14, 4, 33, 15],
      [4, 39, 13, 1, 40, 14],

      // 8
      [2, 121, 97],
      [2, 60, 38, 2, 61, 39],
      [4, 40, 18, 2, 41, 19],
      [4, 40, 14, 2, 41, 15],

      // 9
      [2, 146, 116],
      [3, 58, 36, 2, 59, 37],
      [4, 36, 16, 4, 37, 17],
      [4, 36, 12, 4, 37, 13],

      // 10
      [2, 86, 68, 2, 87, 69],
      [4, 69, 43, 1, 70, 44],
      [6, 43, 19, 2, 44, 20],
      [6, 43, 15, 2, 44, 16],

      // 11
      [4, 101, 81],
      [1, 80, 50, 4, 81, 51],
      [4, 50, 22, 4, 51, 23],
      [3, 36, 12, 8, 37, 13],

      // 12
      [2, 116, 92, 2, 117, 93],
      [6, 58, 36, 2, 59, 37],
      [4, 46, 20, 6, 47, 21],
      [7, 42, 14, 4, 43, 15],

      // 13
      [4, 133, 107],
      [8, 59, 37, 1, 60, 38],
      [8, 44, 20, 4, 45, 21],
      [12, 33, 11, 4, 34, 12],

      // 14
      [3, 145, 115, 1, 146, 116],
      [4, 64, 40, 5, 65, 41],
      [11, 36, 16, 5, 37, 17],
      [11, 36, 12, 5, 37, 13],

      // 15
      [5, 109, 87, 1, 110, 88],
      [5, 65, 41, 5, 66, 42],
      [5, 54, 24, 7, 55, 25],
      [11, 36, 12, 7, 37, 13],

      // 16
      [5, 122, 98, 1, 123, 99],
      [7, 73, 45, 3, 74, 46],
      [15, 43, 19, 2, 44, 20],
      [3, 45, 15, 13, 46, 16],

      // 17
      [1, 135, 107, 5, 136, 108],
      [10, 74, 46, 1, 75, 47],
      [1, 50, 22, 15, 51, 23],
      [2, 42, 14, 17, 43, 15],

      // 18
      [5, 150, 120, 1, 151, 121],
      [9, 69, 43, 4, 70, 44],
      [17, 50, 22, 1, 51, 23],
      [2, 42, 14, 19, 43, 15],

      // 19
      [3, 141, 113, 4, 142, 114],
      [3, 70, 44, 11, 71, 45],
      [17, 47, 21, 4, 48, 22],
      [9, 39, 13, 16, 40, 14],

      // 20
      [3, 135, 107, 5, 136, 108],
      [3, 67, 41, 13, 68, 42],
      [15, 54, 24, 5, 55, 25],
      [15, 43, 15, 10, 44, 16],

      // 21
      [4, 144, 116, 4, 145, 117],
      [17, 68, 42],
      [17, 50, 22, 6, 51, 23],
      [19, 46, 16, 6, 47, 17],

      // 22
      [2, 139, 111, 7, 140, 112],
      [17, 74, 46],
      [7, 54, 24, 16, 55, 25],
      [34, 37, 13],

      // 23
      [4, 151, 121, 5, 152, 122],
      [4, 75, 47, 14, 76, 48],
      [11, 54, 24, 14, 55, 25],
      [16, 45, 15, 14, 46, 16],

      // 24
      [6, 147, 117, 4, 148, 118],
      [6, 73, 45, 14, 74, 46],
      [11, 54, 24, 16, 55, 25],
      [30, 46, 16, 2, 47, 17],

      // 25
      [8, 132, 106, 4, 133, 107],
      [8, 75, 47, 13, 76, 48],
      [7, 54, 24, 22, 55, 25],
      [22, 45, 15, 13, 46, 16],

      // 26
      [10, 142, 114, 2, 143, 115],
      [19, 74, 46, 4, 75, 47],
      [28, 50, 22, 6, 51, 23],
      [33, 46, 16, 4, 47, 17],

      // 27
      [8, 152, 122, 4, 153, 123],
      [22, 73, 45, 3, 74, 46],
      [8, 53, 23, 26, 54, 24],
      [12, 45, 15, 28, 46, 16],

      // 28
      [3, 147, 117, 10, 148, 118],
      [3, 73, 45, 23, 74, 46],
      [4, 54, 24, 31, 55, 25],
      [11, 45, 15, 31, 46, 16],

      // 29
      [7, 146, 116, 7, 147, 117],
      [21, 73, 45, 7, 74, 46],
      [1, 53, 23, 37, 54, 24],
      [19, 45, 15, 26, 46, 16],

      // 30
      [5, 145, 115, 10, 146, 116],
      [19, 75, 47, 10, 76, 48],
      [15, 54, 24, 25, 55, 25],
      [23, 45, 15, 25, 46, 16],

      // 31
      [13, 145, 115, 3, 146, 116],
      [2, 74, 46, 29, 75, 47],
      [42, 54, 24, 1, 55, 25],
      [23, 45, 15, 28, 46, 16],

      // 32
      [17, 145, 115],
      [10, 74, 46, 23, 75, 47],
      [10, 54, 24, 35, 55, 25],
      [19, 45, 15, 35, 46, 16],

      // 33
      [17, 145, 115, 1, 146, 116],
      [14, 74, 46, 21, 75, 47],
      [29, 54, 24, 19, 55, 25],
      [11, 45, 15, 46, 46, 16],

      // 34
      [13, 145, 115, 6, 146, 116],
      [14, 74, 46, 23, 75, 47],
      [44, 54, 24, 7, 55, 25],
      [59, 46, 16, 1, 47, 17],

      // 35
      [12, 151, 121, 7, 152, 122],
      [12, 75, 47, 26, 76, 48],
      [39, 54, 24, 14, 55, 25],
      [22, 45, 15, 41, 46, 16],

      // 36
      [6, 151, 121, 14, 152, 122],
      [6, 75, 47, 34, 76, 48],
      [46, 54, 24, 10, 55, 25],
      [2, 45, 15, 64, 46, 16],

      // 37
      [17, 152, 122, 4, 153, 123],
      [29, 74, 46, 14, 75, 47],
      [49, 54, 24, 10, 55, 25],
      [24, 45, 15, 46, 46, 16],

      // 38
      [4, 152, 122, 18, 153, 123],
      [13, 74, 46, 32, 75, 47],
      [48, 54, 24, 14, 55, 25],
      [42, 45, 15, 32, 46, 16],

      // 39
      [20, 147, 117, 4, 148, 118],
      [40, 75, 47, 7, 76, 48],
      [43, 54, 24, 22, 55, 25],
      [10, 45, 15, 67, 46, 16],

      // 40
      [19, 148, 118, 6, 149, 119],
      [18, 75, 47, 31, 76, 48],
      [34, 54, 24, 34, 55, 25],
      [20, 45, 15, 61, 46, 16]
    ];

    var qrRSBlock = function(totalCount, dataCount) {
      var _this = {};
      _this.totalCount = totalCount;
      _this.dataCount = dataCount;
      return _this;
    };

    var _this = {};

    var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {

      switch(errorCorrectionLevel) {
      case QRErrorCorrectionLevel.L :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
      case QRErrorCorrectionLevel.M :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
      case QRErrorCorrectionLevel.Q :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
      case QRErrorCorrectionLevel.H :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
      default :
        return undefined;
      }
    };

    _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {

      var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);

      if (typeof rsBlock == 'undefined') {
        throw 'bad rs block @ typeNumber:' + typeNumber +
            '/errorCorrectionLevel:' + errorCorrectionLevel;
      }

      var length = rsBlock.length / 3;

      var list = [];

      for (var i = 0; i < length; i += 1) {

        var count = rsBlock[i * 3 + 0];
        var totalCount = rsBlock[i * 3 + 1];
        var dataCount = rsBlock[i * 3 + 2];

        for (var j = 0; j < count; j += 1) {
          list.push(qrRSBlock(totalCount, dataCount) );
        }
      }

      return list;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrBitBuffer
  //---------------------------------------------------------------------

  var qrBitBuffer = function() {

    var _buffer = [];
    var _length = 0;

    var _this = {};

    _this.getBuffer = function() {
      return _buffer;
    };

    _this.getAt = function(index) {
      var bufIndex = Math.floor(index / 8);
      return ( (_buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
    };

    _this.put = function(num, length) {
      for (var i = 0; i < length; i += 1) {
        _this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
      }
    };

    _this.getLengthInBits = function() {
      return _length;
    };

    _this.putBit = function(bit) {

      var bufIndex = Math.floor(_length / 8);
      if (_buffer.length <= bufIndex) {
        _buffer.push(0);
      }

      if (bit) {
        _buffer[bufIndex] |= (0x80 >>> (_length % 8) );
      }

      _length += 1;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrNumber
  //---------------------------------------------------------------------

  var qrNumber = function(data) {

    var _mode = QRMode.MODE_NUMBER;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var data = _data;

      var i = 0;

      while (i + 2 < data.length) {
        buffer.put(strToNum(data.substring(i, i + 3) ), 10);
        i += 3;
      }

      if (i < data.length) {
        if (data.length - i == 1) {
          buffer.put(strToNum(data.substring(i, i + 1) ), 4);
        } else if (data.length - i == 2) {
          buffer.put(strToNum(data.substring(i, i + 2) ), 7);
        }
      }
    };

    var strToNum = function(s) {
      var num = 0;
      for (var i = 0; i < s.length; i += 1) {
        num = num * 10 + chatToNum(s.charAt(i) );
      }
      return num;
    };

    var chatToNum = function(c) {
      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      }
      throw 'illegal char :' + c;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrAlphaNum
  //---------------------------------------------------------------------

  var qrAlphaNum = function(data) {

    var _mode = QRMode.MODE_ALPHA_NUM;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var s = _data;

      var i = 0;

      while (i + 1 < s.length) {
        buffer.put(
          getCode(s.charAt(i) ) * 45 +
          getCode(s.charAt(i + 1) ), 11);
        i += 2;
      }

      if (i < s.length) {
        buffer.put(getCode(s.charAt(i) ), 6);
      }
    };

    var getCode = function(c) {

      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      } else if ('A' <= c && c <= 'Z') {
        return c.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
      } else {
        switch (c) {
        case ' ' : return 36;
        case '$' : return 37;
        case '%' : return 38;
        case '*' : return 39;
        case '+' : return 40;
        case '-' : return 41;
        case '.' : return 42;
        case '/' : return 43;
        case ':' : return 44;
        default :
          throw 'illegal char :' + c;
        }
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qr8BitByte
  //---------------------------------------------------------------------

  var qr8BitByte = function(data) {

    var _mode = QRMode.MODE_8BIT_BYTE;
    var _data = data;
    var _bytes = qrcode.stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _bytes.length;
    };

    _this.write = function(buffer) {
      for (var i = 0; i < _bytes.length; i += 1) {
        buffer.put(_bytes[i], 8);
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrKanji
  //---------------------------------------------------------------------

  var qrKanji = function(data) {

    var _mode = QRMode.MODE_KANJI;
    var _data = data;

    var stringToBytes = qrcode.stringToBytesFuncs['SJIS'];
    if (!stringToBytes) {
      throw 'sjis not supported.';
    }
    !function(c, code) {
      // self test for sjis support.
      var test = stringToBytes(c);
      if (test.length != 2 || ( (test[0] << 8) | test[1]) != code) {
        throw 'sjis not supported.';
      }
    }('\u53cb', 0x9746);

    var _bytes = stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return ~~(_bytes.length / 2);
    };

    _this.write = function(buffer) {

      var data = _bytes;

      var i = 0;

      while (i + 1 < data.length) {

        var c = ( (0xff & data[i]) << 8) | (0xff & data[i + 1]);

        if (0x8140 <= c && c <= 0x9FFC) {
          c -= 0x8140;
        } else if (0xE040 <= c && c <= 0xEBBF) {
          c -= 0xC140;
        } else {
          throw 'illegal char at ' + (i + 1) + '/' + c;
        }

        c = ( (c >>> 8) & 0xff) * 0xC0 + (c & 0xff);

        buffer.put(c, 13);

        i += 2;
      }

      if (i < data.length) {
        throw 'illegal char at ' + (i + 1);
      }
    };

    return _this;
  };

  //=====================================================================
  // GIF Support etc.
  //

  //---------------------------------------------------------------------
  // byteArrayOutputStream
  //---------------------------------------------------------------------

  var byteArrayOutputStream = function() {

    var _bytes = [];

    var _this = {};

    _this.writeByte = function(b) {
      _bytes.push(b & 0xff);
    };

    _this.writeShort = function(i) {
      _this.writeByte(i);
      _this.writeByte(i >>> 8);
    };

    _this.writeBytes = function(b, off, len) {
      off = off || 0;
      len = len || b.length;
      for (var i = 0; i < len; i += 1) {
        _this.writeByte(b[i + off]);
      }
    };

    _this.writeString = function(s) {
      for (var i = 0; i < s.length; i += 1) {
        _this.writeByte(s.charCodeAt(i) );
      }
    };

    _this.toByteArray = function() {
      return _bytes;
    };

    _this.toString = function() {
      var s = '';
      s += '[';
      for (var i = 0; i < _bytes.length; i += 1) {
        if (i > 0) {
          s += ',';
        }
        s += _bytes[i];
      }
      s += ']';
      return s;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64EncodeOutputStream
  //---------------------------------------------------------------------

  var base64EncodeOutputStream = function() {

    var _buffer = 0;
    var _buflen = 0;
    var _length = 0;
    var _base64 = '';

    var _this = {};

    var writeEncoded = function(b) {
      _base64 += String.fromCharCode(encode(b & 0x3f) );
    };

    var encode = function(n) {
      if (n < 0) {
        // error.
      } else if (n < 26) {
        return 0x41 + n;
      } else if (n < 52) {
        return 0x61 + (n - 26);
      } else if (n < 62) {
        return 0x30 + (n - 52);
      } else if (n == 62) {
        return 0x2b;
      } else if (n == 63) {
        return 0x2f;
      }
      throw 'n:' + n;
    };

    _this.writeByte = function(n) {

      _buffer = (_buffer << 8) | (n & 0xff);
      _buflen += 8;
      _length += 1;

      while (_buflen >= 6) {
        writeEncoded(_buffer >>> (_buflen - 6) );
        _buflen -= 6;
      }
    };

    _this.flush = function() {

      if (_buflen > 0) {
        writeEncoded(_buffer << (6 - _buflen) );
        _buffer = 0;
        _buflen = 0;
      }

      if (_length % 3 != 0) {
        // padding
        var padlen = 3 - _length % 3;
        for (var i = 0; i < padlen; i += 1) {
          _base64 += '=';
        }
      }
    };

    _this.toString = function() {
      return _base64;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64DecodeInputStream
  //---------------------------------------------------------------------

  var base64DecodeInputStream = function(str) {

    var _str = str;
    var _pos = 0;
    var _buffer = 0;
    var _buflen = 0;

    var _this = {};

    _this.read = function() {

      while (_buflen < 8) {

        if (_pos >= _str.length) {
          if (_buflen == 0) {
            return -1;
          }
          throw 'unexpected end of file./' + _buflen;
        }

        var c = _str.charAt(_pos);
        _pos += 1;

        if (c == '=') {
          _buflen = 0;
          return -1;
        } else if (c.match(/^\s$/) ) {
          // ignore if whitespace.
          continue;
        }

        _buffer = (_buffer << 6) | decode(c.charCodeAt(0) );
        _buflen += 6;
      }

      var n = (_buffer >>> (_buflen - 8) ) & 0xff;
      _buflen -= 8;
      return n;
    };

    var decode = function(c) {
      if (0x41 <= c && c <= 0x5a) {
        return c - 0x41;
      } else if (0x61 <= c && c <= 0x7a) {
        return c - 0x61 + 26;
      } else if (0x30 <= c && c <= 0x39) {
        return c - 0x30 + 52;
      } else if (c == 0x2b) {
        return 62;
      } else if (c == 0x2f) {
        return 63;
      } else {
        throw 'c:' + c;
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // gifImage (B/W)
  //---------------------------------------------------------------------

  var gifImage = function(width, height) {

    var _width = width;
    var _height = height;
    var _data = new Array(width * height);

    var _this = {};

    _this.setPixel = function(x, y, pixel) {
      _data[y * _width + x] = pixel;
    };

    _this.write = function(out) {

      //---------------------------------
      // GIF Signature

      out.writeString('GIF87a');

      //---------------------------------
      // Screen Descriptor

      out.writeShort(_width);
      out.writeShort(_height);

      out.writeByte(0x80); // 2bit
      out.writeByte(0);
      out.writeByte(0);

      //---------------------------------
      // Global Color Map

      // black
      out.writeByte(0x00);
      out.writeByte(0x00);
      out.writeByte(0x00);

      // white
      out.writeByte(0xff);
      out.writeByte(0xff);
      out.writeByte(0xff);

      //---------------------------------
      // Image Descriptor

      out.writeString(',');
      out.writeShort(0);
      out.writeShort(0);
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(0);

      //---------------------------------
      // Local Color Map

      //---------------------------------
      // Raster Data

      var lzwMinCodeSize = 2;
      var raster = getLZWRaster(lzwMinCodeSize);

      out.writeByte(lzwMinCodeSize);

      var offset = 0;

      while (raster.length - offset > 255) {
        out.writeByte(255);
        out.writeBytes(raster, offset, 255);
        offset += 255;
      }

      out.writeByte(raster.length - offset);
      out.writeBytes(raster, offset, raster.length - offset);
      out.writeByte(0x00);

      //---------------------------------
      // GIF Terminator
      out.writeString(';');
    };

    var bitOutputStream = function(out) {

      var _out = out;
      var _bitLength = 0;
      var _bitBuffer = 0;

      var _this = {};

      _this.write = function(data, length) {

        if ( (data >>> length) != 0) {
          throw 'length over';
        }

        while (_bitLength + length >= 8) {
          _out.writeByte(0xff & ( (data << _bitLength) | _bitBuffer) );
          length -= (8 - _bitLength);
          data >>>= (8 - _bitLength);
          _bitBuffer = 0;
          _bitLength = 0;
        }

        _bitBuffer = (data << _bitLength) | _bitBuffer;
        _bitLength = _bitLength + length;
      };

      _this.flush = function() {
        if (_bitLength > 0) {
          _out.writeByte(_bitBuffer);
        }
      };

      return _this;
    };

    var getLZWRaster = function(lzwMinCodeSize) {

      var clearCode = 1 << lzwMinCodeSize;
      var endCode = (1 << lzwMinCodeSize) + 1;
      var bitLength = lzwMinCodeSize + 1;

      // Setup LZWTable
      var table = lzwTable();

      for (var i = 0; i < clearCode; i += 1) {
        table.add(String.fromCharCode(i) );
      }
      table.add(String.fromCharCode(clearCode) );
      table.add(String.fromCharCode(endCode) );

      var byteOut = byteArrayOutputStream();
      var bitOut = bitOutputStream(byteOut);

      // clear code
      bitOut.write(clearCode, bitLength);

      var dataIndex = 0;

      var s = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;

      while (dataIndex < _data.length) {

        var c = String.fromCharCode(_data[dataIndex]);
        dataIndex += 1;

        if (table.contains(s + c) ) {

          s = s + c;

        } else {

          bitOut.write(table.indexOf(s), bitLength);

          if (table.size() < 0xfff) {

            if (table.size() == (1 << bitLength) ) {
              bitLength += 1;
            }

            table.add(s + c);
          }

          s = c;
        }
      }

      bitOut.write(table.indexOf(s), bitLength);

      // end code
      bitOut.write(endCode, bitLength);

      bitOut.flush();

      return byteOut.toByteArray();
    };

    var lzwTable = function() {

      var _map = {};
      var _size = 0;

      var _this = {};

      _this.add = function(key) {
        if (_this.contains(key) ) {
          throw 'dup key:' + key;
        }
        _map[key] = _size;
        _size += 1;
      };

      _this.size = function() {
        return _size;
      };

      _this.indexOf = function(key) {
        return _map[key];
      };

      _this.contains = function(key) {
        return typeof _map[key] != 'undefined';
      };

      return _this;
    };

    return _this;
  };

  var createDataURL = function(width, height, getPixel) {
    var gif = gifImage(width, height);
    for (var y = 0; y < height; y += 1) {
      for (var x = 0; x < width; x += 1) {
        gif.setPixel(x, y, getPixel(x, y) );
      }
    }

    var b = byteArrayOutputStream();
    gif.write(b);

    var base64 = base64EncodeOutputStream();
    var bytes = b.toByteArray();
    for (var i = 0; i < bytes.length; i += 1) {
      base64.writeByte(bytes[i]);
    }
    base64.flush();

    return 'data:image/gif;base64,' + base64;
  };

  //---------------------------------------------------------------------
  // returns qrcode function.

  return qrcode;
}();

// multibyte support
!function() {

  qrcode.stringToBytesFuncs['UTF-8'] = function(s) {
    // http://stackoverflow.com/questions/18729405/how-to-convert-utf8-string-to-byte-array
    function toUTF8Array(str) {
      var utf8 = [];
      for (var i=0; i < str.length; i++) {
        var charcode = str.charCodeAt(i);
        if (charcode < 0x80) utf8.push(charcode);
        else if (charcode < 0x800) {
          utf8.push(0xc0 | (charcode >> 6),
              0x80 | (charcode & 0x3f));
        }
        else if (charcode < 0xd800 || charcode >= 0xe000) {
          utf8.push(0xe0 | (charcode >> 12),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
        // surrogate pair
        else {
          i++;
          // UTF-16 encodes 0x10000-0x10FFFF by
          // subtracting 0x10000 and splitting the
          // 20 bits of 0x0-0xFFFFF into two halves
          charcode = 0x10000 + (((charcode & 0x3ff)<<10)
            | (str.charCodeAt(i) & 0x3ff));
          utf8.push(0xf0 | (charcode >>18),
              0x80 | ((charcode>>12) & 0x3f),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
      }
      return utf8;
    }
    return toUTF8Array(s);
  };

}();

(function (factory) {
  if (typeof define === 'function' && define.amd) {
      define([], factory);
  } else if (typeof exports === 'object') {
      module.exports = factory();
  }
}(function () {
    return qrcode;
}));

;
/* Life Player · outils communs (compatibles télés Samsung 2018+ : pas de ?. ni ??) */
var U = (function () {
  'use strict';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /** Crée un élément : el('div.cls#id', {attrs}, [enfants | texte]) */
  function el(tag, attrs, children) {
    var m = tag.match(/^([a-z0-9]+)?((?:[.#][\w-]+)*)$/i);
    var node = document.createElement((m && m[1]) || 'div');
    if (m && m[2]) {
      m[2].replace(/([.#])([\w-]+)/g, function (_, k, v) {
        if (k === '.') node.classList.add(v); else node.id = v;
      });
    }
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'text') node.textContent = v;
        else if (k === 'html') node.innerHTML = themeText(v);
        else if (k === 'style' && typeof v === 'object') Object.keys(v).forEach(function (s) {
          // Télés Samsung (navigateur ancien) : « inset » et « gap » des flex ne sont pas compris
          if (s === 'inset') { node.style.top = node.style.right = node.style.bottom = node.style.left = v[s]; }
          else if (s === 'gap') { node.style.gap = v[s]; node.setAttribute('data-gap', v[s]); }
          else node.style[s] = typeof v[s] === 'string' ? themeText(v[s]) : v[s];
        });
        else if (k.indexOf('on') === 0 && typeof v === 'function') node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v === true ? '' : typeof v === 'string' ? themeText(v) : v);
      });
    }
    (children || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      node.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    });
    return node;
  }

  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /** « NL| Law & Order » → { title: 'Law & Order', tag: 'NL' } (préfixe de langue ou de pays des fournisseurs). */
  // « NL| », « |FR| », « [EN] », « 4K-FR | » : tout code court suivi de | ] ) ; avec « - » ou « : », seulement un code de langue connu
  var TITLE_PIPE = /^\s*[\|\[\(]?\s*([A-Z0-9]{2,4}(?:[ \-][A-Z0-9]{2,4})?)\s*[\|\]\)]+\s*/;
  // « FR - TF1 », et aussi avec la qualité : « FR 4K- TF1 » (étiquette « FR 4K »)
  var TITLE_DASH = /^\s*(([A-Z]{2,6})(?:\s+(?:4K|8K|UHD|FHD|HD|SD|HEVC|H265))?)\s*[:\-–]\s+/;
  var LANGS = ' FR EN NL AR DE ES IT PT TR UK US BE CA MA DZ TN PL RU SE NO DK FI GR RO IN KR JP CN VF VO VOST VOSTFR MULTI SC LAT ';
  function splitTitle(name) {
    var s = String(name || ''), m = TITLE_PIPE.exec(s);
    if (!m) { m = TITLE_DASH.exec(s); if (m && LANGS.indexOf(' ' + m[2] + ' ') < 0) m = null; }
    if (!m || s.length - m[0].length < 2) return { title: s.trim(), tag: '' };
    return { title: s.slice(m[0].length).trim(), tag: m[1].replace(/\s+/g, ' ') };
  }
  /** 151841 → « 151 841 » */
  function fmtInt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hhmm(ms) { var d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function dateStr(ms) {
    var d = new Date(ms);
    return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear();
  }
  function duration(ms) {
    if (!ms || ms < 0) return '0:00';
    var s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    return h > 0 ? h + ':' + pad(m) + ':' + pad(r) : m + ':' + pad(r);
  }
  function b64decode(s) {
    try { return decodeURIComponent(escape(atob(s))); } catch (e) { return s || ''; }
  }

  /* ---------- Stockage local ---------- */
  var store = {
    get: function (k, def) {
      try { var v = localStorage.getItem('lp_' + k); return v === null ? def : JSON.parse(v); } catch (e) { return def; }
    },
    set: function (k, v) {
      try { localStorage.setItem('lp_' + k, JSON.stringify(v)); } catch (e) { /* plein ou interdit */ }
    },
    del: function (k) { try { localStorage.removeItem('lp_' + k); } catch (e) {} }
  };

  /* ---------- Thème « Noir & Bleu électrique » (ui_theme = 2), comme l'appli Android ----------
     Choisi au démarrage (changer de thème bleu ⇄ autre relance l'interface) : les ors deviennent bleu électrique,
     les violets bleu nuit, les ivoires et beiges blanc glacé ou gris bleuté ; rouges, verts, blancs et noirs ne changent pas.
     Logos et images de l'accueil : versions « _blue » des fichiers d'origine. */
  // Ancien thème 1 « Diamant améthyste » = violet + option Diamant (le Diamant s'applique maintenant au violet comme au bleu)
  if (store.get('ui_theme', 0) === 1) { store.set('ui_theme', 0); store.set('lp_diamond', true); }
  var BLUE = store.get('ui_theme', 0) === 2;
  /* Thème 3 « Zellige, bleu royal et or » (comme Android) : seuls les violets deviennent bleu royal (même saturation et luminosité),
     l'or et l'ivoire restent ; images de l'accueil en « _royal », rosaces de zellige dans des images prêtes (img/zellige_home.png, intro_zellige.jpg). */
  var ROYAL = store.get('ui_theme', 0) === 3;
  // Option « Zellige 3D » : rosaces en relief (images prêtes en « _3d »)
  var Z3D = ROYAL && !!store.get('lp_zellige3d', false);
  var ROYAL_TOKENS = { '0b0612': '030818', '1a1029': '0b1636', '2c1a45': '162b62', '1a0b2e': '0a1433', '4a1f73': '1f3f98', '8b5cc7': '6f8fd8', b4a99c: 'a7b0cc' };
  function royalRgb(R, G, B) {
    var hex = ((1 << 24) | (R << 16) | (G << 8) | B).toString(16).slice(1);
    if (ROYAL_TOKENS[hex]) { var t = ROYAL_TOKENS[hex]; return [parseInt(t.substr(0, 2), 16), parseInt(t.substr(2, 2), 16), parseInt(t.substr(4, 2), 16)]; }
    var r = R / 255, g = G / 255, b = B / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), ch = mx - mn;
    if (ch < 0.015) return [R, G, B];
    var h = mx === r ? 60 * (((g - b) / ch) % 6) : mx === g ? 60 * ((b - r) / ch + 2) : 60 * ((r - g) / ch + 4);
    if (h < 0) h += 360;
    if (h < 250 || h >= 340) return [R, G, B];
    var l = (mx + mn) / 2, s = (l <= 0 || l >= 1) ? 0 : ch / (1 - Math.abs(2 * l - 1)), o = hslRgb(224, s, l);
    return [Math.round(o[0] * 255), Math.round(o[1] * 255), Math.round(o[2] * 255)];
  }
  var BLUE_TOKENS = { e2b85a: '2e9bff', b07a22: '1662d0', f8e7b0: 'bfe6ff', '4a1f73': '0e3a78', '8b5cc7': '5fb8ff', '0b0612': '04060b',
    '1a1029': '0a1120', '2c1a45': '10213f', b4a99c: '8c9db8', '1a0b2e': '02101f', f6eedd: 'eef5ff' };
  var BLUE_RAMP = [[0, 4, 20, 60], [0.35, 16, 90, 220], [0.62, 31, 143, 255], [0.82, 0, 194, 255], [1, 225, 245, 255]];
  function hslRgb(h, s, l) {
    var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, k = Math.floor(h / 60);
    var p = k === 0 ? [c, x, 0] : k === 1 ? [x, c, 0] : k === 2 ? [0, c, x] : k === 3 ? [0, x, c] : k === 4 ? [x, 0, c] : [c, 0, x];
    return [p[0] + m, p[1] + m, p[2] + m];
  }
  /** [r, g, b] de 0 à 255 → couleur du thème bleu */
  function blueRgb(R, G, B) {
    var hex = ((1 << 24) | (R << 16) | (G << 8) | B).toString(16).slice(1);
    if (BLUE_TOKENS[hex]) { var t = BLUE_TOKENS[hex]; return [parseInt(t.substr(0, 2), 16), parseInt(t.substr(2, 2), 16), parseInt(t.substr(4, 2), 16)]; }
    var r = R / 255, g = G / 255, b = B / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), ch = mx - mn;
    if (ch < 0.015) return [R, G, B];
    var h = mx === r ? 60 * (((g - b) / ch) % 6) : mx === g ? 60 * ((b - r) / ch + 2) : 60 * ((r - g) / ch + 4);
    if (h < 0) h += 360;
    var l = (mx + mn) / 2, s = (l <= 0 || l >= 1) ? 0 : ch / (1 - Math.abs(2 * l - 1)), o;
    if (h >= 250 && h < 340) o = hslRgb(218, s, l);
    else if (h >= 15 && h <= 75 && ch >= 0.25) {
      var tt = Math.min(1, Math.max(0, (0.2126 * r + 0.7152 * g + 0.0722 * b) * 1.05));
      o = [225 / 255, 245 / 255, 1];
      for (var i = 1; i < BLUE_RAMP.length; i++) if (tt <= BLUE_RAMP[i][0]) {
        var a = BLUE_RAMP[i - 1], z = BLUE_RAMP[i], f = (tt - a[0]) / (z[0] - a[0]);
        o = [(a[1] + (z[1] - a[1]) * f) / 255, (a[2] + (z[2] - a[2]) * f) / 255, (a[3] + (z[3] - a[3]) * f) / 255]; break;
      }
    } else if (h >= 15 && h <= 75) o = hslRgb(212, s, l);
    else return [R, G, B];
    return [Math.round(o[0] * 255), Math.round(o[1] * 255), Math.round(o[2] * 255)];
  }
  function hx(n) { return (n < 16 ? '0' : '') + Math.max(0, Math.min(255, n)).toString(16); }
  /** Convertit toutes les couleurs (#rgb, #rrggbb, #rrggbbaa, rgb(), rgba()) d'un texte CSS, HTML ou style */
  function themeColors(s) {
    if (!(BLUE || ROYAL) || typeof s !== 'string') return s;
    s = s.replace(/#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g, function (all, v) {
      if (v.length <= 4) v = v.replace(/./g, function (c) { return c + c; });
      var o = (ROYAL ? royalRgb : blueRgb)(parseInt(v.substr(0, 2), 16), parseInt(v.substr(2, 2), 16), parseInt(v.substr(4, 2), 16));
      return '#' + hx(o[0]) + hx(o[1]) + hx(o[2]) + (v.length === 8 ? v.substr(6, 2) : '');
    });
    // couleurs codées « %23rrggbb » des images SVG intégrées (matelassé Diamant)
    s = s.replace(/%23([0-9a-fA-F]{6})(?![0-9a-fA-F])/g, function (all, v) {
      var o = (ROYAL ? royalRgb : blueRgb)(parseInt(v.substr(0, 2), 16), parseInt(v.substr(2, 2), 16), parseInt(v.substr(4, 2), 16));
      return '%23' + hx(o[0]) + hx(o[1]) + hx(o[2]);
    });
    return s.replace(/rgb(a?)\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(,\s*[\d.]+\s*)?\)/g, function (all, a, r, g, b, al) {
      var o = (ROYAL ? royalRgb : blueRgb)(+r, +g, +b);
      return 'rgb' + a + '(' + o[0] + ',' + o[1] + ',' + o[2] + (al || '') + ')';
    });
  }
  /** Chemin d'image : logo « Lifeplayer TV » (le même dans tous les thèmes, nom inclus) et, en thème bleu, images de l'accueil en bleu */
  function themeImg(p) {
    if (typeof p !== 'string') return p;
    // Logo net : fichier réduit à l'avance selon la taille affichée (le navigateur réduit mal une grande image)
    p = p.replace(/img\/logo_mark(_blue)?\.png/g, 'img/lp_logo_240.png').replace(/img\/logo_horizontal(_blue)?\.png/g, 'img/lp_logo_360.png')
      .replace(/img\/home_logo(_blue)?\.png/g, 'img/lp_logo_540.png');
    if (ROYAL) return p.replace(/img\/(tile_live|tile_movies|tile_series|tile_replay)\.jpg/g, 'img/$1_royal.jpg');
    if (!BLUE) return p;
    return p.replace(/img\/(logo_word|logo_divider|tile_live|tile_movies|tile_series|tile_replay|intro_bg)\.(png|jpg)/g, 'img/$1_blue.$2');
  }
  function themeText(s) { return themeColors(themeImg(s)); }
  // Écran de démarrage (index.html installé sur la télé) : nouveau logo, quel que soit le thème
  Array.prototype.slice.call(document.querySelectorAll('img[src]')).forEach(function (im) { var s = im.getAttribute('src'), n = themeImg(s); if (n !== s) im.setAttribute('src', n); });
  // Grand logo de l'écran de démarrage : image pleine taille
  Array.prototype.slice.call(document.querySelectorAll('#intro img')).forEach(function (im) { if (/lp_logo/.test(im.getAttribute('src'))) im.setAttribute('src', 'img/lp_logo.png'); });
  if (ROYAL) {
    // Fond de l'amorce : dégradé bleu nuit et rosaces dans une image prête (léger pour la télé)
    var zs = document.createElement('style'); zs.setAttribute('data-zellige', '');
    zs.textContent = '#intro { background: #030818 url(img/intro_zellige' + (Z3D ? '_3d' : '') + '.jpg) 0 0 / 1920px 1080px no-repeat; }';
    document.head.appendChild(zs);
  }
  if (BLUE || ROYAL) {
    // Feuille de style principale : relue et remplacée par sa version bleue (même ordre, même priorité)
    Array.prototype.slice.call(document.querySelectorAll('link[rel=stylesheet]')).forEach(function (lk) {
      try {
        var x = new XMLHttpRequest(); x.open('GET', lk.href, false); x.send();
        if ((x.status !== 200 && x.status !== 0) || !x.responseText) return;
        var st = document.createElement('style'); st.setAttribute('data-fixed', '');
        st.textContent = themeText(x.responseText.replace(/url\((['"]?)\.\.\//g, 'url($1'));
        lk.parentNode.insertBefore(st, lk); lk.parentNode.removeChild(lk);
      } catch (e) { /* on garde la feuille d'origine */ }
    });
    // Dégradés déjà présents dans index.html
    Array.prototype.slice.call(document.querySelectorAll('stop[stop-color]')).forEach(function (st) { st.setAttribute('stop-color', themeColors(st.getAttribute('stop-color'))); });
    // Touches d'or du logo gardées en bleu : titres en relief, cadres des tuiles, barre de chargement (règles non converties)
    var gold = document.createElement('style'); gold.setAttribute('data-gold', '');
    gold.textContent = [
      '#stage .home .tile .name, #stage .home .clock .h, #stage .header .clock, #stage .lux-title, #stage .lp-lt, #stage #intro .intro-brand b, #stage .sh-title {',
      ' background-image: linear-gradient(180deg, #fff7dc 0%, #f8e7b0 16%, #e2b85a 44%, #a86f1c 58%, #e9c877 80%, #fff1c8 100%);',
      ' -webkit-filter: drop-shadow(0 2px 0 #6b4510) drop-shadow(0 6px 8px rgba(0,0,0,.6)); filter: drop-shadow(0 2px 0 #6b4510) drop-shadow(0 6px 8px rgba(0,0,0,.6)); }',
      '#stage .home .tile:before { background: linear-gradient(135deg, #f8e7b0 0%, #6b4510 12%, #f3d690 25%, #4e310a 37%, #f8e7b0 50%, #7a4f12 62%, #f1d48a 75%, #4e310a 87%, #f8e7b0 100%); }',
      '#intro .intro-bar { background: linear-gradient(90deg, #9a6a1c, #f6d98d 55%, #e2b85a 80%, #b07a22); }',
      '#intro .intro-bar:before { background: #17110a; }',
      '#intro .intro-bar:after { background: linear-gradient(135deg, #f6d98d, #e2b85a 50%, #b07a22); }',
      '#intro .intro-pct { color: #1a0b2e; }'
    ].join('\n');
    if (BLUE) document.head.appendChild(gold);
  }

  /* ---------- SHA-256 (pour l'identifiant d'appareil) ---------- */
  function sha256(ascii) {
    function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
    var maxWord = Math.pow(2, 32), result = '', words = [], i, j;
    var asciiBitLength = ascii.length * 8;
    var hash = [], k = [], primeCounter = 0, isComposite = {};
    for (var candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    hash = hash.slice(0, 8);
    ascii = unescape(encodeURIComponent(ascii));
    asciiBitLength = ascii.length * 8;
    ascii += '\x80';
    while (ascii.length % 64 - 56) ascii += '\x00';
    for (i = 0; i < ascii.length; i++) {
      j = ascii.charCodeAt(i);
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words.length] = ((asciiBitLength / maxWord) | 0);
    words[words.length] = (asciiBitLength);
    for (j = 0; j < words.length;) {
      var w = words.slice(j, j += 16), oldHash = hash;
      hash = hash.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2], a = hash[0], e = hash[4];
        var temp1 = hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ ((~e) & hash[6])) + k[i] +
          (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        var temp2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
      }
      for (i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { var b = (hash[i] >> (j * 8)) & 255; result += ((b < 16) ? 0 : '') + b.toString(16); }
    return result;
  }

  function onTizen() { return typeof tizen !== 'undefined' || typeof webapis !== 'undefined'; }

  /* ---------- Espacement « gap » des flex sur les télés qui ne le comprennent pas (navigateur avant Chrome 84) ---------- */
  var flexGapOk = (function () {
    var d = document.createElement('div');
    d.style.display = 'flex'; d.style.flexDirection = 'column'; d.style.rowGap = '1px'; d.style.position = 'absolute';
    d.appendChild(document.createElement('div')); d.appendChild(document.createElement('div'));
    document.documentElement.appendChild(d);
    var ok = d.scrollHeight === 1;
    d.parentNode.removeChild(d);
    return ok;
  })();
  if (!flexGapOk) document.documentElement.classList.add('nogap');

  function applyGap(node) {
    var g = node.getAttribute('data-gap');
    if (!g) return;
    var dir = getComputedStyle(node).flexDirection;
    var wrap = getComputedStyle(node).flexWrap === 'wrap';
    var kids = Array.prototype.filter.call(node.children, function (c) { return getComputedStyle(c).position !== 'absolute'; });
    kids.forEach(function (c, i) {
      if (wrap) { c.style.marginRight = g; c.style.marginBottom = g; return; }
      if (dir.indexOf('column') === 0) c.style.marginTop = i ? g : '';
      else c.style.marginLeft = i ? g : '';
    });
  }
  /** Adapte une feuille de style pour les télés : « inset » → top/right/bottom/left ; « gap » des flex → marges */
  function fixCss(css) {
    css = themeText(css);
    css = css.replace(/inset\s*:\s*0(px)?\s*(;|(?=}))/g, 'top:0;right:0;bottom:0;left:0;');
    if (flexGapOk) return css;
    var extra = [];
    css.replace(/([^{}]+)\{([^{}]*)\}/g, function (all, sel, body) {
      if (!/display\s*:\s*(inline-)?flex/.test(body)) return all;
      var g = body.match(/(?:^|;|\s)gap\s*:\s*([^;]+)/);
      if (!g) return all;
      var v = g[1].trim().split(/\s+/)[0];
      var column = /flex-direction\s*:\s*column/.test(body);
      var wrap = /flex-wrap\s*:\s*wrap/.test(body);
      sel.split(',').forEach(function (s) {
        s = s.trim(); if (!s) return;
        if (wrap) extra.push('.nogap ' + s + ' > * { margin-right:' + v + '; margin-bottom:' + v + '; }');
        else extra.push('.nogap ' + s + ' > * + * { margin-' + (column ? 'top' : 'left') + ':' + v + '; }');
      });
      return all;
    });
    return css + '\n' + extra.join('\n');
  }
  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        Array.prototype.forEach.call(m.addedNodes, function (n) {
          if (n.tagName === 'STYLE' && !n.hasAttribute('data-fixed')) { n.setAttribute('data-fixed', ''); n.textContent = fixCss(n.textContent); }
        });
      });
    }).observe(document.head, { childList: true });
  }

  if (!flexGapOk && typeof MutationObserver !== 'undefined') {
    new MutationObserver(function (muts) {
      var seen = [];
      muts.forEach(function (m) {
        var t = m.target;
        if (t.nodeType === 1 && t.hasAttribute('data-gap') && seen.indexOf(t) < 0) seen.push(t);
        Array.prototype.forEach.call(m.addedNodes, function (n) {
          if (n.nodeType !== 1) return;
          if (n.hasAttribute('data-gap')) seen.push(n);
          Array.prototype.forEach.call(n.querySelectorAll('[data-gap]'), function (x) { seen.push(x); });
        });
      });
      seen.forEach(applyGap);
    }).observe(document.documentElement, { childList: true, subtree: true });
  }

  /* ---------- Pictos dessinés (les polices des télés n'ont pas tous les symboles ni les émojis) ---------- */
  var S_ = ' fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
  var F_ = ' fill="currentColor"';
  var ICONS = {
    '⏻': '<path d="M12 3v8"' + S_ + '/><path d="M6.6 6.5a8 8 0 1 0 10.8 0"' + S_ + '/>',
    '⟳': '<path d="M20 12a8 8 0 1 1-2.3-5.7"' + S_ + '/><path d="M20 4v5h-5"' + S_ + '/>',
    '↻': '<path d="M20 12a8 8 0 1 1-2.3-5.7"' + S_ + '/><path d="M20 4v5h-5"' + S_ + '/>',
    '⇄': '<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"' + S_ + '/>',
    '↩': '<path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"' + S_ + '/>',
    '⚙': '<path' + F_ + ' fill-rule="evenodd" d="M19.1 12.9c.1-.3.1-.6.1-.9s0-.6-.1-.9l2-1.6c.2-.1.2-.4.1-.6l-1.9-3.3c-.1-.2-.4-.3-.6-.2l-2.4 1c-.5-.4-1-.7-1.6-.9l-.4-2.6c0-.2-.2-.4-.5-.4h-3.8c-.2 0-.4.2-.5.4l-.4 2.6c-.6.2-1.1.6-1.6.9l-2.4-1c-.2-.1-.5 0-.6.2L2.7 8.9c-.1.2-.1.5.1.6l2 1.6c0 .3-.1.6-.1.9s0 .6.1.9l-2 1.6c-.2.1-.2.4-.1.6l1.9 3.3c.1.2.4.3.6.2l2.4-1c.5.4 1 .7 1.6.9l.4 2.6c0 .2.2.4.5.4h3.8c.2 0 .4-.2.5-.4l.4-2.6c.6-.2 1.1-.6 1.6-.9l2.4 1c.2.1.5 0 .6-.2l1.9-3.3c.1-.2.1-.5-.1-.6l-2-1.6zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z"/>',
    '⚠': '<path d="M12 3l10 17H2z"' + S_ + '/><path d="M12 10v4M12 17v.3"' + S_ + '/>',
    'ℹ': '<circle cx="12" cy="12" r="9"' + S_ + '/><path d="M12 11v6M12 7.5v.3"' + S_ + '/>',
    'ⓘ': '<circle cx="12" cy="12" r="9"' + S_ + '/><path d="M12 11v6M12 7.5v.3"' + S_ + '/>',
    '🌐': '<circle cx="12" cy="12" r="9"' + S_ + '/><ellipse cx="12" cy="12" rx="4" ry="9"' + S_ + '/><path d="M3.5 9h17M3.5 15h17"' + S_ + '/>',
    '🎞': '<rect x="3" y="4" width="18" height="16" rx="2"' + S_ + '/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"' + S_ + '/>',
    '🎬': '<path d="M3 10h18v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"' + S_ + '/><path d="M3 10l1-5h16.5l-1 5M9 5l-2 5M15 5l-2 5"' + S_ + '/>',
    '👤': '<circle cx="12" cy="8" r="4"' + F_ + '/><path d="M4 21a8 8 0 0 1 16 0z"' + F_ + '/>',
    '📺': '<rect x="2.5" y="6.5" width="19" height="13" rx="2"' + S_ + '/><path d="M8 2.5l4 4 4-4M8 22h8"' + S_ + '/>',
    '🔍': '<circle cx="10.5" cy="10.5" r="6.5"' + S_ + '/><path d="M15.5 15.5L21 21"' + S_ + '/>',
    '🗑': '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"' + S_ + '/>',
    '✎': '<path d="M4 20l1-5L15 5l4 4L9 19z"' + S_ + '/>',
    '☰': '<path d="M4 6h16M4 12h16M4 18h16"' + S_ + '/>',
    '⏸': '<rect x="6" y="5" width="4" height="14" rx="1"' + F_ + '/><rect x="14" y="5" width="4" height="14" rx="1"' + F_ + '/>',
    '♪': '<path d="M9 18V5l10-2v13"' + S_ + '/><circle cx="6.5" cy="18" r="2.5"' + F_ + '/><circle cx="16.5" cy="16" r="2.5"' + F_ + '/>',
    '☾': '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"' + F_ + '/>',
    '♡': '<path d="M12 20s-7.5-4.6-9.2-9.1C1.5 7.5 3.7 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.7 1.2-1.6 2.8-2.7 4.8-2.7 3.5 0 5.7 3 4.4 6.4C19.5 15.4 12 20 12 20z"' + S_ + '/>',
    '♥': '<path d="M12 20s-7.5-4.6-9.2-9.1C1.5 7.5 3.7 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.7 1.2-1.6 2.8-2.7 4.8-2.7 3.5 0 5.7 3 4.4 6.4C19.5 15.4 12 20 12 20z"' + F_ + '/>',
    '⚡': '<path' + F_ + ' d="M13.5 2L4.5 13.5h6.5L10 22l9.5-12H13z"/>',
    '▦': '<rect x="3" y="4" width="18" height="16" rx="2"' + S_ + '/><path d="M3 9.5h18M3 14.5h18M9 4v16"' + S_ + '/>'
  };
  var iconRe = new RegExp('(' + Object.keys(ICONS).map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')️?', 'g');
  var iconTest = new RegExp(iconRe.source);
  function iconHtml(g) {
    return '<span class="ico"><svg viewBox="0 0 24 24" width="100%" height="100%">' + ICONS[g] + '</svg></span>';
  }
  /** Remplace les symboles connus d'un nœud texte par leurs pictos dessinés. */
  function iconizeText(t) {
    var p = t.parentNode;
    if (!p || !iconTest.test(t.data)) return;
    var tag = p.nodeName;
    if (tag === 'STYLE' || tag === 'SCRIPT' || tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'TITLE' || p.namespaceURI === 'http://www.w3.org/2000/svg') return;
    var frag = document.createDocumentFragment(), last = 0, m;
    iconRe.lastIndex = 0;
    while ((m = iconRe.exec(t.data))) {
      if (m.index > last) frag.appendChild(document.createTextNode(t.data.slice(last, m.index)));
      var s = document.createElement('span');
      s.innerHTML = iconHtml(m[1]);
      frag.appendChild(s.firstChild);
      last = m.index + m[0].length;
    }
    if (last < t.data.length) frag.appendChild(document.createTextNode(t.data.slice(last)));
    p.replaceChild(frag, t);
  }
  function iconize(node) {
    if (!node) return;
    if (node.nodeType === 3) { iconizeText(node); return; }
    if (node.nodeType !== 1 || !iconTest.test(node.textContent || '')) return;
    var walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, null, false), list = [], n;
    while ((n = walker.nextNode())) list.push(n);
    list.forEach(iconizeText);
  }
  if (typeof MutationObserver !== 'undefined') {
    var startIcons = function () {
      iconize(document.body);
      new MutationObserver(function (muts) {
        muts.forEach(function (m) {
          if (m.type === 'characterData') iconizeText(m.target);
          else Array.prototype.forEach.call(m.addedNodes, iconize);
        });
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    };
    if (document.body) startIcons(); else document.addEventListener('DOMContentLoaded', startIcons);
  }

  return { splitTitle: splitTitle, fmtInt: fmtInt, iconize: iconize, iconHtml: iconHtml, fixCss: fixCss, flexGapOk: flexGapOk, $: $, $all: $all, el: el, esc: esc, pad: pad, hhmm: hhmm, dateStr: dateStr, duration: duration,
    b64decode: b64decode, store: store, sha256: sha256, onTizen: onTizen,
    blue: BLUE, royal: ROYAL, themeColors: themeColors, themeImg: themeImg };
})();

;
/* Life Player · français / anglais.
   Chaque écran ajoute ses propres textes avec I18N.add({ fr: {...}, en: {...} }).
   Langue : choix enregistré (auto / fr / en) ; auto = langue de la télé. */
var I18N = (function () {
  'use strict';
  var DICT = { fr: {}, en: {} };
  var lang = 'fr';

  function add(d) {
    ['fr', 'en'].forEach(function (l) {
      Object.keys(d[l] || {}).forEach(function (k) { DICT[l][k] = d[l][k]; });
    });
  }

  function t(key, vars) {
    var s = DICT[lang][key];
    if (s === undefined) s = DICT.fr[key];
    if (s === undefined) s = key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(vars[k]); });
    return s;
  }

  function systemLang(cb) {
    var nav = (navigator.language || 'fr').toLowerCase();
    try {
      if (typeof tizen !== 'undefined' && tizen.systeminfo) {
        tizen.systeminfo.getPropertyValue('LOCALE', function (l) {
          cb(String(l.language || nav).toLowerCase().indexOf('fr') === 0 ? 'fr' : 'en');
        }, function () { cb(nav.indexOf('fr') === 0 ? 'fr' : 'en'); });
        return;
      }
    } catch (e) { /* pas sur une télé */ }
    cb(nav.indexOf('fr') === 0 ? 'fr' : 'en');
  }

  /** Applique la langue enregistrée (« auto » = celle de la télé). */
  function init(cb) {
    var choice = U.store.get('lang', 'auto');
    if (choice === 'fr' || choice === 'en') { lang = choice; cb(); return; }
    systemLang(function (l) { lang = l; cb(); });
  }

  function choice() { return U.store.get('lang', 'auto'); }
  function setChoice(c) { U.store.set('lang', c); }

  add({
    fr: {
      err_generic: 'Connexion impossible. Vérifiez votre connexion Internet, puis réessayez.',
      err_timeout: 'Le serveur de votre abonnement met trop de temps à répondre. Patientez une minute, puis réessayez.',
      err_network: 'Impossible de joindre le serveur de votre abonnement. Vérifiez votre connexion Internet et l\'adresse saisie.',
      err_denied: 'Votre fournisseur refuse l\'accès : identifiant ou mot de passe incorrect, ou abonnement expiré.',
      err_blocked_ip: 'Le serveur de votre abonnement refuse l\'accès pour le moment, souvent après trop d\'essais. Patientez une heure, puis réessayez. Si cela continue, contactez votre fournisseur.',
      err_server: 'Le serveur de votre abonnement ne répond pas correctement pour le moment. Réessayez dans quelques minutes. Si cela continue, contactez votre fournisseur.',
      err_too_many: 'Trop de connexions sur votre abonnement en ce moment. S\'il est ouvert sur un autre appareil, arrêtez-le, puis patientez quelques minutes avant de réessayer.',
      sw_title: 'Changement de playlist', sw_connecting: 'Connexion à « {n} »…',
      sw_help: 'Pas besoin de redémarrer : les chaînes, films et séries de cette playlist se chargent tout de suite.',
      sw_failed: 'Impossible d\'ouvrir « {n} »', sw_stay: 'Vous restez sur « {n} ».', sw_retry: 'Réessayer', sw_done: '✓ Playlist « {n} » activée',
      err_notfound: 'Introuvable chez votre fournisseur. Vérifiez l\'adresse saisie.',
      loading: 'Chargement…',
      back: 'Retour',
      ok: 'OK',
      cancel: 'Annuler',
      lifetime: 'À vie',
      notice: 'Life Player est uniquement un lecteur multimédia : il ne fournit, n\'héberge ni ne vend aucune chaîne, aucun film ni aucun contenu. Vous êtes seul responsable des playlists que vous ajoutez ; Life Player n\'est pas responsable de leur contenu.'
    },
    en: {
      err_generic: 'Can\'t connect. Check your Internet connection, then try again.',
      err_timeout: 'Your subscription\'s server is taking too long to answer. Wait a minute, then try again.',
      err_network: 'Can\'t reach your subscription\'s server. Check your Internet connection and the address you entered.',
      err_denied: 'Your provider refuses access: wrong username or password, or expired subscription.',
      err_blocked_ip: 'Your subscription\'s server is refusing access for now, often after too many attempts. Wait an hour, then try again. If it keeps happening, contact your provider.',
      err_server: 'Your subscription\'s server isn\'t responding properly right now. Try again in a few minutes. If it keeps happening, contact your provider.',
      err_too_many: 'Too many connections on your subscription right now. If it\'s open on another device, stop it, then wait a few minutes before trying again.',
      sw_title: 'Switching playlist', sw_connecting: 'Connecting to “{n}”…',
      sw_help: 'No need to restart: this playlist\'s channels, movies and series load right away.',
      sw_failed: 'Cannot open “{n}”', sw_stay: 'You stay on “{n}”.', sw_retry: 'Try again', sw_done: '✓ Playlist “{n}” activated',
      err_notfound: 'Not found at your provider. Check the address you entered.',
      loading: 'Loading…',
      back: 'Back',
      ok: 'OK',
      cancel: 'Cancel',
      lifetime: 'Lifetime',
      notice: 'Life Player is only a media player: it does not provide, host or sell any channel, movie or content. You alone are responsible for the playlists you add; Life Player is not responsible for their content.'
    }
  });

  return { add: add, t: t, init: init, choice: choice, setChoice: setChoice, get lang() { return lang; } };
})();
var T = I18N.t;

;
/* Life Player · réseau. Sur la télé : accès direct (config.xml autorise tous les sites).
   Sur le PC (test) : passage par le petit serveur local /proxy pour contourner la sécurité du navigateur. */
var Net = (function () {
  'use strict';
  var DEV = !U.onTizen() && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);

  // Quand le fournisseur refuse (403 / 429 / 509), les demandes secondaires (guide, fiches) sont mises en pause
  // 3 min au lieu d'insister : insister aggrave le blocage de l'adresse IP.
  var pauseUntil = 0;
  function paused() { return Date.now() < pauseUntil; }

  function url(u) { return DEV ? '/proxy?url=' + encodeURIComponent(u) : u; }

  function request(method, u, opts) {
    opts = opts || {};
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest();
      x.open(method, opts.direct ? u : url(u), true);
      x.timeout = opts.timeout || 30000;
      if (opts.headers) Object.keys(opts.headers).forEach(function (h) { x.setRequestHeader(h, opts.headers[h]); });
      x.onload = function () {
        if (x.status >= 200 && x.status < 300) resolve(x.responseText);
        else {
          var err = new Error('HTTP ' + x.status);
          err.status = x.status; err.body = x.responseText;
          if (!opts.direct && (x.status === 403 || x.status === 429 || x.status === 509)) pauseUntil = Date.now() + 3 * 60000;
          reject(err);
        }
      };
      x.onerror = function () { var e = new Error('network'); e.network = true; reject(e); };
      x.ontimeout = function () { var e = new Error('timeout'); e.timeout = true; reject(e); };
      x.send(opts.body || null);
    });
  }

  function text(u, opts) { return request('GET', u, opts); }
  function json(u, opts) { return text(u, opts).then(function (t) { return JSON.parse(t); }); }
  function postJson(u, body, headers) {
    var h = { 'Content-Type': 'application/json' };
    Object.keys(headers || {}).forEach(function (k) { h[k] = headers[k]; });
    return request('POST', u, { headers: h, body: JSON.stringify(body), direct: true }).then(function (t) { return t ? JSON.parse(t) : null; });
  }

  /** Message d'erreur compréhensible */
  function friendly(e) {
    if (!e) return T('err_generic');
    if (e.timeout) return T('err_timeout');
    if (e.network) return T('err_network');
    if (e.status === 401 || e.status === 403) return T('err_blocked_ip');
    if (e.status === 429 || e.status === 509) return T('err_too_many');
    if (e.status === 404) return T('err_notfound');
    if (e.status) return T('err_server');
    // Messages déjà rédigés pour le client : affichés tels quels ; erreurs techniques brutes : message général
    if (e instanceof SyntaxError || e instanceof TypeError || e instanceof RangeError || /^(HTTP |network$|timeout$)/.test(e.message || '')) return T('err_generic');
    return e.message || T('err_generic');
  }

  return { text: text, json: json, postJson: postJson, friendly: friendly, paused: paused, DEV: DEV };
})();

;
/* Life Player · fournisseurs IPTV : codes Xtream et listes M3U.
   Un lien M3U de type get.php?username=…&password=… est lu via l'API Xtream (bien plus léger). */
var Api = (function () {
  'use strict';

  function normServer(s) {
    s = String(s || '').trim().replace(/\/+$/, '');
    if (!/^https?:\/\//i.test(s)) s = 'http://' + s;
    return s;
  }

  /** get.php?username=…&password=… → codes Xtream */
  function xtreamFromM3u(url) {
    var m = String(url || '').trim().match(/^(https?:\/\/[^/?#]+)(\/[^?#]*)?\?(.*)$/i);
    if (!m || !/get\.php$/i.test(m[2] || '')) return null;
    var q = {};
    m[3].split('&').forEach(function (p) {
      var i = p.indexOf('=');
      if (i > 0) { try { q[decodeURIComponent(p.slice(0, i))] = decodeURIComponent(p.slice(i + 1)); } catch (e) {} }
    });
    if (!q.username || !q.password) return null;
    return { type: 'xtream', server: m[1], user: q.username, pass: q.password };
  }

  function resolve(source) {
    if (!source) return null;
    if (source.type === 'm3u') return xtreamFromM3u(source.url) || source;
    return source;
  }

  /* ================================================================ Xtream */
  function Xtream(src) {
    var server = normServer(src.server), user = String(src.user).trim(), pass = String(src.pass).trim();
    function api(action, extra) {
      var u = server + '/player_api.php?username=' + encodeURIComponent(user) + '&password=' + encodeURIComponent(pass);
      return action ? u + '&action=' + action + (extra || '') : u;
    }
    var liveFormat = U.store.get('live_format', 'ts');

    // Infos du compte : une seule demande pour 60 s (connexion + date d'expiration + contrôles après un échec de lecture)
    var infoP = null, infoAt = 0;
    function info() {
      if (infoP && Date.now() - infoAt < 60000) return infoP;
      infoAt = Date.now();
      infoP = Net.json(api());
      infoP.catch(function () { infoP = null; });
      return infoP;
    }

    this.check = function () {
      return info().then(function (r) {
        if (!r || !r.user_info) throw new Error(T('api_not_xtream'));
        if (String(r.user_info.auth) !== '1') throw new Error(T('api_rejected'));
        // Compte reconnu mais inutilisable : on dit pourquoi (suspendu, expiré)
        var st = String(r.user_info.status || '').toLowerCase();
        if (st === 'banned' || st === 'disabled') throw new Error(T('api_blocked'));
        if (st === 'expired') {
          var ex = parseInt(r.user_info.exp_date, 10);
          throw new Error(ex > 0 ? T('api_expired_on', { date: U.dateStr(ex * 1000) }) : T('api_expired'));
        }
        return r;
      });
    };

    this.expiry = function () {
      return info().then(function (r) {
        var e = r && r.user_info && r.user_info.exp_date;
        if (!e || e === 'null') return T('api_unlimited');
        return U.dateStr(Number(e) * 1000);
      });
    };

    this.load = function (kind) {
      var acts = { live: ['get_live_categories', 'get_live_streams'], movie: ['get_vod_categories', 'get_vod_streams'], series: ['get_series_categories', 'get_series'] }[kind];
      return Promise.all([Net.json(api(acts[0]), { timeout: 60000 }), Net.json(api(acts[1]), { timeout: 120000 })]).then(function (res) {
        var cats = (res[0] || []).map(function (c) { return { id: String(c.category_id), name: c.category_name || '—' }; });
        var items = (res[1] || []).map(function (s) {
          if (kind === 'live') {
            var ext = liveFormat === 'm3u8' ? 'm3u8' : 'ts';
            return { id: String(s.stream_id), name: s.name || '', logo: s.stream_icon || '', cat: String(s.category_id), kind: 'live',
              url: server + '/live/' + user + '/' + pass + '/' + s.stream_id + '.' + ext,
              archive: String(s.tv_archive) === '1' ? (Number(s.tv_archive_duration) || 1) : 0 };
          }
          var o;
          if (kind === 'movie') {
            o = { id: String(s.stream_id), name: s.name || '', logo: s.stream_icon || '', cat: String(s.category_id), kind: 'movie',
              url: server + '/movie/' + user + '/' + pass + '/' + s.stream_id + '.' + (s.container_extension || 'mp4'), rating: s.rating, added: +s.added || 0 };
          } else {
            o = { id: String(s.series_id), name: s.name || '', logo: s.cover || '', cat: String(s.category_id), kind: 'series', rating: s.rating, added: +(s.last_modified || s.added) || 0 };
          }
          // Numéro TMDB, si le fournisseur le met dans la liste : sert à afficher l'âge conseillé sur les affiches de la Recherche
          var tm = String(s.tmdb || s.tmdb_id || '').trim();
          if (/^\d{1,9}$/.test(tm) && +tm > 0) o.tmdb = tm;
          return o;
        });
        return { categories: cats, items: items };
      });
    };

    this.shortEpg = function (ch) {
      return Net.json(api('get_short_epg', '&stream_id=' + encodeURIComponent(ch.id) + '&limit=8')).then(function (r) {
        return ((r && r.epg_listings) || []).map(function (e) {
          return { title: U.b64decode(e.title), desc: U.b64decode(e.description),
            start: Number(e.start_timestamp) * 1000, end: Number(e.stop_timestamp || e.end_timestamp) * 1000 };
        }).sort(function (a, b) { return a.start - b.start; });
      });
    };

    this.details = function (item) {
      var act = item.kind === 'movie' ? 'get_vod_info&vod_id=' : 'get_series_info&series_id=';
      return Net.json(api(null) + '&action=' + act + encodeURIComponent(item.id)).then(function (r) {
        var i = (r && r.info) || {};
        function pick() { for (var a = 0; a < arguments.length; a++) { var v = String(i[arguments[a]] == null ? '' : i[arguments[a]]).trim(); if (v && v !== 'null') return v; } return ''; }
        var backdrop = Array.isArray(i.backdrop_path) ? i.backdrop_path[0] : i.backdrop_path;
        var details = { plot: pick('plot', 'description'), genre: pick('genre'), release: pick('releasedate', 'releaseDate', 'release_date', 'year'),
          rating: pick('rating'), duration: pick('duration'), cast: pick('cast', 'actors'), director: pick('director'),
          age: pick('age', 'mpaa_rating', 'rating_mpaa', 'certification', 'classification', 'content_rating', 'pg'),
          tmdb: pick('tmdb_id', 'tmdb'),
          backdrop: /^https?:/.test(backdrop || '') ? backdrop : '' };
        if (item.kind === 'series') {
          var eps = [];
          var seasons = (r && r.episodes) || {};
          Object.keys(seasons).forEach(function (sk) {
            (seasons[sk] || []).forEach(function (e, idx) {
              var info = e.info || {};
              eps.push({ id: String(e.id), title: e.title || '', season: Number(sk) || Number(e.season) || 1,
                number: Number(e.episode_num) || idx + 1, plot: info.plot || '', duration: info.duration || '',
                image: /^https?:/.test(info.movie_image || '') ? info.movie_image : '',
                url: server + '/series/' + user + '/' + pass + '/' + e.id + '.' + (e.container_extension || 'mp4') });
            });
          });
          eps.sort(function (a, b) { return a.season - b.season || a.number - b.number; });
          details.episodes = eps;
        }
        return details;
      });
    };
  }

  /* ================================================================== M3U */
  // Titre d'une ligne #EXTINF : tout ce qui suit la premiere virgule hors des guillemets des attributs
  // (un titre peut contenir des virgules : « Film, Le (2012) »).
  function extinfTitle(l) {
    var q = false;
    for (var i = 0; i < l.length; i++) {
      var c = l.charAt(i);
      if (c === '"') q = !q;
      else if (c === ',' && !q) return l.slice(i + 1).trim();
    }
    return '';
  }

  function M3u(src) {
    var parsed = null;
    function parse() {
      if (parsed) return Promise.resolve(parsed);
      return Net.text(src.url, { timeout: 180000 }).then(function (txt) {
        var res = { live: { categories: [], items: [] }, movie: { categories: [], items: [] }, series: { categories: [], items: [] } };
        var seen = { live: {}, movie: {}, series: {} };
        var lines = txt.split(/\r?\n/), info = null;
        for (var i = 0; i < lines.length; i++) {
          var l = lines[i].trim();
          if (!l) continue;
          if (l.indexOf('#EXTINF') === 0) {
            var a = {};
            l.replace(/([\w-]+)="([^"]*)"/g, function (_, k, v) { a[k.toLowerCase()] = v; });
            info = { name: extinfTitle(l) || a['tvg-name'] || '—', logo: a['tvg-logo'] || '', group: a['group-title'] || T('api_no_category'), epg: a['tvg-id'] || '' };
          } else if (l.charAt(0) !== '#' && info) {
            var kind = /\/movie\//.test(l) ? 'movie' : /\/series\//.test(l) ? 'movie' : 'live';
            var bucket = res[kind];
            if (!seen[kind][info.group]) { seen[kind][info.group] = true; bucket.categories.push({ id: info.group, name: info.group }); }
            bucket.items.push({ id: l, name: info.name, logo: info.logo, cat: info.group, kind: kind, url: l, epgId: info.epg, archive: 0 });
            info = null;
          }
        }
        parsed = res;
        return res;
      });
    }
    this.check = function () {
      return parse().then(function (r) { if (!r.live.items.length && !r.movie.items.length) throw new Error(T('api_empty_m3u')); });
    };
    this.expiry = function () { return Promise.resolve(null); };
    this.load = function (kind) { return parse().then(function (r) { return r[kind]; }); };
    this.shortEpg = function () { return Promise.resolve([]); };
    this.details = function () { return Promise.resolve({ episodes: [] }); };
  }

  function provider(source) {
    var s = resolve(source);
    if (!s) return null;
    return s.type === 'xtream' ? new Xtream(s) : new M3u(s);
  }

  /** Nom court affiché (le serveur, jamais les identifiants). */
  function label(source) {
    if (!source) return '—';
    if (source.name) return source.name;            // nom choisi par le client
    var raw = source.type === 'xtream' ? source.server : source.url;
    var m = String(raw || '').match(/^(?:https?:\/\/)?([^/:?#]+)/i);
    return m ? m[1] : '—';
  }

  I18N.add({
    fr: {
      api_not_xtream: 'Cette adresse ne correspond pas à un abonnement TV. Vérifiez l\'adresse du serveur donnée par votre fournisseur.',
      api_rejected: 'Identifiant ou mot de passe incorrect, ou abonnement expiré. Vérifiez vos codes ou contactez votre fournisseur.',
      api_blocked: 'Ce compte a été suspendu par votre fournisseur. Contactez-le pour le réactiver.',
      api_expired: 'L\'abonnement de cette playlist a expiré. Contactez votre fournisseur pour le renouveler.',
      api_expired_on: 'L\'abonnement de cette playlist a expiré le {date}. Contactez votre fournisseur pour le renouveler.',
      api_unlimited: 'illimitée',
      api_no_category: 'Sans catégorie',
      api_empty_m3u: 'Aucune chaîne trouvée avec ce lien. Vérifiez le lien donné par votre fournisseur.'
    },
    en: {
      api_not_xtream: 'This address isn\'t a TV subscription. Check the server address your provider gave you.',
      api_rejected: 'Wrong username or password, or expired subscription. Check your codes or contact your provider.',
      api_blocked: 'This account has been suspended by your provider. Contact them to reactivate it.',
      api_expired: 'This playlist\'s subscription has expired. Contact your provider to renew it.',
      api_expired_on: 'This playlist\'s subscription expired on {date}. Contact your provider to renew it.',
      api_unlimited: 'unlimited',
      api_no_category: 'No category',
      api_empty_m3u: 'No channel found with this link. Check the link your provider gave you.'
    }
  });

  return { provider: provider, resolve: resolve, label: label };
})();

;
/* Life Player · panel d'activation (même base Supabase que l'appli Android).
   Identifiant de la télé : MAC au format AA:BB:… et code à 6 chiffres, dérivés de l'identifiant Samsung (DUID). */
var Panel = (function () {
  'use strict';
  var CFG = {
    url: 'https://olxlnhsimhptsadztobg.supabase.co',
    key: 'sb_publishable_m4e4f9yWDgwswfqFZ6e_xA_IeRx8lgk',
    site: 'https://lifeplayertv.com',
    mirror: 'https://lifeplayer-tv.github.io'   // secours (même contenu) si le serveur ne répond pas
  };
  var VERSION = 'Life Player Samsung';
  try { VERSION += ' ' + tizen.application.getCurrentApplication().appInfo.version; } catch (e) {}

  function deviceSeed() {
    try { if (typeof webapis !== 'undefined' && webapis.productinfo) return 'tizen:' + webapis.productinfo.getDuid(); } catch (e) {}
    var s = U.store.get('device_seed', null);           // sur le PC (test) : identifiant aléatoire gardé
    if (!s) { s = 'web:' + Date.now() + ':' + Math.random(); U.store.set('device_seed', s); }
    return s;
  }

  var seed = deviceSeed();
  var h = U.sha256(seed + ':life-mac');
  var mac = [0, 2, 4, 6, 8, 10].map(function (i) { return h.substr(i, 2).toUpperCase(); }).join(':');
  var ch = U.sha256(seed + ':life-code');
  var code = ('000000' + (parseInt(ch.substr(0, 6), 16) % 1000000)).slice(-6);

  var state = {
    access: U.store.get('access', null),   // { status, expires, lifetime }
    checkedAt: 0,
    checking: false
  };

  function effective(a) {
    if (!a) return null;
    if ((a.status === 'trial' || a.status === 'active') && !a.lifetime && a.expires && a.expires * 1000 < Date.now()) return 'expired';
    return a.status;
  }
  function locked() { var s = effective(state.access); return s === 'expired' || s === 'blocked' || s === 'code_mismatch'; }

  function label() {
    var a = state.access, s = effective(a);
    if (!a) return T('pn_checking');
    var d = a.expires ? U.dateStr(a.expires * 1000) : '';
    if (s === 'active') return a.lifetime ? T('lifetime') : T('pn_until', { date: d });
    if (s === 'trial') return T('pn_trial_until', { date: d });
    if (s === 'blocked') return T('pn_blocked');
    if (s === 'code_mismatch') return T('pn_code_refused');
    return d ? T('pn_expired_on', { date: d }) : T('pn_expired');
  }

  function playlistJson(src) {
    if (!src) return {};
    var o = src.type === 'xtream' ? { type: 'xtream', server: src.server, user: src.user, pass: src.pass } : { type: 'm3u', url: src.url, epg: src.epg || null };
    if (src.name) o.name = src.name;
    return o;
  }

  /** Interroge le panel. onPlaylist(source) est appelé si une nouvelle playlist a été envoyée depuis le site,
      onCmds(ordres) s'il y a de nouveaux ordres sur les playlists enregistrées (modifier / supprimer). */
  function hello(currentSource, onPlaylist, onCmds) {
    if (state.checking) return Promise.resolve();
    state.checking = true;
    probe();
    // Playlist en cours + toutes celles enregistrées (le panel affiche la liste)
    var cur = playlistJson(currentSource);
    var all = window.App && App.state && App.state.playlists;
    if (currentSource && all && all.length) cur.list = all.map(playlistJson);
    var current = JSON.stringify(cur);
    var changed = current !== U.store.get('reported_playlist', null);
    var body = { p_mac: mac, p_code: code, p_version: VERSION };
    if (changed) body.p_tv_playlist = JSON.parse(current);
    return Net.postJson(CFG.url + '/rest/v1/rpc/device_hello', body, { apikey: CFG.key, Authorization: 'Bearer ' + CFG.key })
      .then(function (r) {
        if (!r || r.status === 'rate_limited') return;
        if (changed && r.status !== 'code_mismatch') U.store.set('reported_playlist', current);
        state.access = { status: r.status, expires: r.expires || null, lifetime: !!r.lifetime };
        state.checkedAt = Date.now();
        U.store.set('access', state.access);
        var p = r.playlist, at = r.playlist_at || 0;
        if (p && at > U.store.get('panel_playlist_at', 0) && !locked()) {
          U.store.set('panel_playlist_at', at);
          var src = p.type === 'xtream' ? { type: 'xtream', server: p.server, user: p.user, pass: p.pass } : { type: 'm3u', url: p.url, epg: p.epg || null };
          var base = function (s) { if (!s) return ''; var c = JSON.parse(JSON.stringify(s)); delete c.name; return JSON.stringify(c); };
          var name = (p.name && String(p.name).trim()) || null;
          if (base(src) !== base(currentSource)) { if (name) src.name = name; onPlaylist(src); }
          else if (currentSource && name && name !== currentSource.name) { currentSource.name = name; U.store.set('source', currentSource); }
        }
        // Ordres du panel sur les playlists : chacun n'est appliqué qu'une fois
        var done = U.store.get('panel_cmd_id', 0);
        var cmds = (r.pl_cmds || []).filter(function (c) { return c && c.id > done && c.match; })
          .sort(function (a, b) { return a.id - b.id; });
        if (cmds.length) {
          U.store.set('panel_cmd_id', cmds[cmds.length - 1].id);
          if (onCmds) onCmds(cmds);
        }
      })
      .catch(function () { /* hors connexion : on garde le dernier accès connu */ })
      .then(function () { state.checking = false; });
  }

  /** Signale une vidéo en panne. Résultat : 'ok', 'dup', 'too_many' ou 'error'. */
  function report(kind, title, category, playlist, reason) {
    var body = { p_mac: mac, p_code: code, p_kind: kind, p_title: String(title || '').slice(0, 200),
      p_category: category || null, p_playlist: playlist || null, p_reason: reason ? String(reason).slice(0, 300) : null };
    return Net.postJson(CFG.url + '/rest/v1/rpc/device_report', body, { apikey: CFG.key, Authorization: 'Bearer ' + CFG.key })
      .then(function (r) {
        if (r && r.dup) return 'dup';
        if (r && r.ok) return 'ok';
        return r && r.error === 'too_many' ? 'too_many' : 'error';
      }, function () { return 'error'; });
  }

  /* Site en ligne pour le QR code : le serveur, ou GitHub Pages s'il ne répond pas (revérifié au plus chaque minute). */
  var useMirror = false, probedAt = 0;
  function currentSite() { return useMirror ? CFG.mirror : CFG.site; }
  function probe() {
    if (Date.now() - probedAt < 60000) return;
    probedAt = Date.now();
    try {
      var x = new XMLHttpRequest();
      x.open('HEAD', CFG.site + '/update.json?t=' + Date.now(), true);
      x.timeout = 8000;
      x.onload = function () { useMirror = !(x.status >= 200 && x.status < 400); };
      x.onerror = x.ontimeout = function () { useMirror = true; };
      x.send();
    } catch (e) {}
  }
  probe();
  function siteUrl() { probe(); return currentSite() + '/#mac=' + mac + '&code=' + code; }
  /** Page d'activation du site, MAC et code déjà remplis (après « # », jamais envoyés au serveur). */
  function activationUrl() { probe(); return currentSite() + '/activation.html#mac=' + mac + '&code=' + code; }
  /** Écran de bienvenue : pendant l'essai, ou tant que le panel n'a jamais répondu. */
  function inTrial() { return !state.access || effective(state.access) === 'trial'; }

  I18N.add({
    fr: {
      pn_checking: 'vérification…', pn_until: 'jusqu\'au {date}', pn_trial_until: 'Essai jusqu\'au {date}',
      pn_blocked: 'Bloqué', pn_code_refused: 'Code refusé', pn_expired_on: 'Expiré le {date}', pn_expired: 'Expiré'
    },
    en: {
      pn_checking: 'checking…', pn_until: 'until {date}', pn_trial_until: 'Trial until {date}',
      pn_blocked: 'Blocked', pn_code_refused: 'Code refused', pn_expired_on: 'Expired on {date}', pn_expired: 'Expired'
    }
  });

  return { mac: mac, code: code, state: state, hello: hello, report: report, locked: locked, label: label, effective: effective,
    siteUrl: siteUrl, probe: probe, activationUrl: activationUrl, inTrial: inTrial,
    get siteLabel() { return currentSite().replace(/^https?:\/\//, ''); } };
})();

;
/* Life Player · lecteur vidéo.
   Sur la télé : AVPlay (lecteur Samsung, gère TS, HLS, MP4, MKV…). Sur le PC (test) : balise <video>.
   Interface commune : Player.play(url, {onState, onTime, onError, onEnd, onNotice}, {live}), pause, resume, stop, seek, rect…

   Robustesse :
   1. Son non pris en charge par la télé (DTS…) : passage automatique sur une autre piste audio du film.
   2. Format refusé par AVPlay : nouvel essai avec le second lecteur de la télé (balise <video>).
   3. Coupure réseau en cours de lecture (erreur ou chargement bloqué) : reconnexion automatique
      (3 essais, 2 s / 4 s / 8 s) et reprise à l'endroit atteint.
   4. describe() : codecs du flux (« vidéo H.265 · son DTS · MKV ») pour les messages d'erreur. */
var Player = (function () {
  'use strict';
  var av = (typeof webapis !== 'undefined' && webapis.avplay) ? webapis.avplay : null;
  var objEl = document.getElementById('av-player');
  var vidEl = document.getElementById('html-player');
  var cb = {};
  var state = 'idle';        // idle | buffering | playing | paused
  var currentUrl = null;
  var rect = null;            // null = plein écran
  var ses = null;             // session de lecture en cours
  var sid = 0;                // identifiant du moteur ouvert (ignore les rappels d'un moteur fermé)

  var MAX_RETRIES = 3;
  var STALL_MS = 30000;       // chargement bloqué plus longtemps que ça après le début = coupure
  // Chaînes en direct : image bloquée 5 s = relance (jusqu'à 5 fois de suite, 1 s après la coupure)
  var LIVE_STALL_MS = 5000, LIVE_MAX_RETRIES = 5;
  function maxRetries() { return ses && ses.live ? LIVE_MAX_RETRIES : MAX_RETRIES; }
  var watchTimer = null;
  // Sons que cette génération de télés Samsung ne décode pas
  var BAD_AUDIO = /DTS|TRUEHD|MLP/i;

  function emit(name, a, b) { if (cb[name]) try { cb[name](a, b); } catch (e) {} }
  function setState(s) { state = s; emit('onState', s); }

  var fmt = 'fit';            // taille de l'image en plein écran : fit (image entière) | zoom (plein écran, bords rognés) | stretch (étirée)

  /** Largeur et hauteur de la vidéo en cours (AVPlay), ou null si inconnues. */
  function videoSize() {
    try {
      var v = (av.getCurrentStreamInfo() || []).filter(function (t) { return t.type === 'VIDEO'; })[0];
      var x = v ? extraOf(v) : {}, w = +x.Width || +x.width, h = +x.Height || +x.height;
      return w > 0 && h > 0 ? { w: w, h: h } : null;
    } catch (e) { return null; }
  }

  function applyRect() {
    var r = rect || { x: 0, y: 0, w: 1920, h: 1080 };
    var mode = rect ? 'fit' : fmt;     // vignette (aperçu) : toujours l'image entière
    var useAv = av && !(ses && ses.html);
    var elx = useAv ? objEl : vidEl;
    elx.style.left = r.x + 'px'; elx.style.top = r.y + 'px'; elx.style.width = r.w + 'px'; elx.style.height = r.h + 'px';
    if (!useAv) { vidEl.style.objectFit = mode === 'zoom' ? 'cover' : mode === 'stretch' ? 'fill' : 'contain'; return; }
    var d = r, method = mode === 'fit' ? 'PLAYER_DISPLAY_MODE_LETTER_BOX' : 'PLAYER_DISPLAY_MODE_FULL_SCREEN';
    if (mode === 'zoom') {
      // Plein écran sans déformer : la vidéo est agrandie jusqu'à couvrir l'écran, les bords qui dépassent sont coupés
      var s = videoSize();
      if (s) {
        var k = Math.max(r.w / s.w, r.h / s.h), w = Math.round(s.w * k), h = Math.round(s.h * k);
        d = { x: r.x - Math.round((w - r.w) / 2), y: r.y - Math.round((h - r.h) / 2), w: w, h: h };
      } else method = 'PLAYER_DISPLAY_MODE_LETTER_BOX';
    }
    try { av.setDisplayMethod(method); } catch (e) {}
    try { av.setDisplayRect(d.x, d.y, d.w, d.h); } catch (e) {
      try { av.setDisplayMethod('PLAYER_DISPLAY_MODE_LETTER_BOX'); av.setDisplayRect(r.x, r.y, r.w, r.h); } catch (e2) {}
    }
  }

  /** Zone d'affichage : {x,y,w,h} en pixels 1920×1080, ou null pour le plein écran. */
  function setRect(r) { rect = r; applyRect(); }

  /* ------------------------------------------------------------------ Codecs */
  var CODECS = [
    [/^(H264|AVC|AVC1|X264)/, 'H.264'], [/^(HEVC|HVC1|HEV1|H265|X265)/, 'H.265'], [/^VP9|VP09/, 'VP9'], [/^VP8/, 'VP8'],
    [/^(AV1|AV01)/, 'AV1'], [/^(MPEG2|MP2V|MPG2)/, 'MPEG-2'], [/^(XVID|DIVX|DX50|MP4V|FMP4|MPEG4)/, 'MPEG-4 / DivX'],
    [/^(WVC1|VC1|WMV)/, 'VC-1 / WMV'], [/DTS/, 'DTS'], [/^(E-?AC-?3|EC-3|DDP)/, 'E-AC3 (Dolby Digital Plus)'],
    [/^(AC-?3|A52|DD)/, 'AC3 (Dolby Digital)'], [/TRUEHD|MLP/, 'Dolby TrueHD'], [/^(AAC|MP4A)/, 'AAC'],
    [/^(MP3|MPGA|MP2|MPA)/, 'MP3'], [/OPUS/, 'Opus'], [/VORBIS/, 'Vorbis'], [/FLAC/, 'FLAC'], [/PCM|LPCM/, 'PCM']
  ];
  function codecName(fourCC) {
    // La télé écrit « audio/x-eac3 », « video/x-h265 » ; d'autres sources « A_DTS », « hvc1 »…
    var x = String(fourCC || '').toUpperCase().replace(/^(AUDIO|VIDEO|TEXT)\//, '').replace(/^X-/, '').replace(/^[AV]_/, '').replace(/\s+/g, '');
    if (!x) return '';
    for (var i = 0; i < CODECS.length; i++) if (CODECS[i][0].test(x)) return CODECS[i][1];
    return x;
  }
  function extraOf(t) { try { return JSON.parse(t.extra_info || '{}') || {}; } catch (e) { return {}; } }
  function fourccOf(t) { var x = extraOf(t); return x.fourCC || x.fourcc || x.codec || ''; }

  /** Description courte des codecs du flux ouvert, ex. « vidéo H.265 · son DTS · MKV ». */
  function describe() {
    var parts = [], video = '', audio = '';
    if (av && ses && !ses.html) {
      try {
        (av.getCurrentStreamInfo() || []).forEach(function (t) {
          var n = codecName(fourccOf(t));
          if (!n) return;
          if (t.type === 'VIDEO') {
            var x = extraOf(t), w = Number(x.Width || x.width), h = Number(x.Height || x.height);
            video = T('pl_video') + ' ' + n + (w && h ? ' ' + w + '×' + h : '');
          }
          if (t.type === 'AUDIO') audio = T('pl_audio') + ' ' + n;
        });
      } catch (e) {}
    }
    if (video) parts.push(video);
    if (audio) parts.push(audio);
    var m = /\.(\w{2,4})(?:\?|$)/.exec(currentUrl || '');
    if (m) parts.push(m[1].toUpperCase());
    return parts.join(' · ');
  }

  /** Infos du flux ouvert pour les barres : taille, codecs, canaux, langues. */
  function streamInfo() {
    var r = { width: 0, height: 0, vcodec: '', acodec: '', channels: 0, alang: '', tlang: '' };
    if (av && ses && !ses.html) {
      try {
        (av.getCurrentStreamInfo() || []).forEach(function (t) {
          var x = extraOf(t);
          if (t.type === 'VIDEO') { r.width = Number(x.Width || x.width) || 0; r.height = Number(x.Height || x.height) || 0; r.vcodec = codecName(fourccOf(t)); }
          if (t.type === 'AUDIO') { r.acodec = codecName(fourccOf(t)); r.channels = Number(x.channels) || 0; r.alang = x.language || ''; }
          if (t.type === 'TEXT') r.tlang = x.track_lang || x.language || '';
        });
      } catch (e) {}
    } else if (vidEl) {
      r.width = vidEl.videoWidth || 0; r.height = vidEl.videoHeight || 0;
    }
    return r;
  }
  /** Débit actuel du flux en Mb/s (0 si la télé ne le donne pas). */
  function bitrate() {
    if (!useAvSafe()) return 0;
    try { var b = Number(av.getStreamingProperty('CURRENT_BANDWIDTH')); return b > 0 ? b / 1000000 : 0; } catch (e) { return 0; }
  }
  function useAvSafe() { return av && !(ses && ses.html); }
  /** Taille de l'image en plein écran : 'fit' (image entière), 'zoom' (plein écran, bords rognés) ou 'stretch' (étirée). */
  function setFormat(mode) {
    fmt = mode === 'zoom' || mode === 'stretch' ? mode : 'fit';
    if (state !== 'idle' || ses) applyRect();
  }
  function getFormat() { return fmt; }

  /* ------------------------------------------------------------------ 1. Piste audio de secours */
  function fixAudio() {
    if (!av) return;
    try {
      var cur = (av.getCurrentStreamInfo() || []).filter(function (t) { return t.type === 'AUDIO'; })[0];
      if (!cur || !BAD_AUDIO.test(fourccOf(cur))) return;
      var curLang = extraOf(cur).language || '';
      var good = (av.getTotalTrackInfo() || []).filter(function (t) { return t.type === 'AUDIO' && !BAD_AUDIO.test(fourccOf(t)); });
      var pick = good.filter(function (t) { return curLang && extraOf(t).language === curLang; })[0] || good[0];
      var bad = codecName(fourccOf(cur));
      if (pick) {
        av.setSelectTrack('AUDIO', pick.index);
        emit('onNotice', { type: 'audio_switch', from: bad, to: codecName(fourccOf(pick)), index: pick.index });
      } else {
        emit('onNotice', { type: 'audio_bad', codec: bad });
      }
    } catch (e) {}
  }

  /* ------------------------------------------------------------------ Moteurs */
  function closeEngines() {
    sid++;
    clearTimeout(ses && ses.stallTimer);
    clearTimeout(ses && ses.retryTimer);
    if (av) {
      try { av.stop(); } catch (e) {}
      try { av.close(); } catch (e) {}
      objEl.style.display = 'none';
    }
    vidEl.onplaying = vidEl.onwaiting = vidEl.ontimeupdate = vidEl.onended = vidEl.onerror = vidEl.onloadedmetadata = null;
    try { vidEl.pause(); vidEl.removeAttribute('src'); vidEl.load(); } catch (e) {}
    vidEl.style.display = 'none';
  }

  function stop() {
    closeEngines();
    clearInterval(watchTimer);
    currentUrl = null;
    ses = null;
    setState('idle');
  }

  function play(url, callbacks, opts) {
    // Même chaîne déjà en cours (ex. aperçu de l'accueil repris par l'écran Direct) : on garde le flux
    // au lieu de le couper et le rouvrir (2 connexions en 1 s, refusées sur un abonnement à 1 connexion).
    if (opts && opts.live && ses && ses.live && url === currentUrl && (state === 'playing' || state === 'buffering')) {
      cb = callbacks || {};
      applyRect();
      setTimeout(function () { if (currentUrl === url) emit('onState', state); }, 0);
      return;
    }
    stop();
    cb = callbacks || {};
    currentUrl = url;
    ses = { url: url, live: !!(opts && opts.live), html: !av, retries: 0, played: false, pos: 0,
      resumeAt: (opts && opts.resumeAt) || 0, okSince: 0,
      stallTimer: null, retryTimer: null, progAt: 0 };
    setState('buffering');
    startEngine();
    // Chaîne : image figée sans signal de chargement (le temps n'avance plus) = coupure, on relance
    if (ses.live) {
      var mine = ses;
      watchTimer = setInterval(function () {
        if (ses !== mine) { clearInterval(watchTimer); return; }
        // En pause ou en chargement : le compte repart de zéro à la reprise
        if (state !== 'playing') { if (ses.progAt) ses.progAt = Date.now(); return; }
        if (ses.played && ses.progAt && Date.now() - ses.progAt > LIVE_STALL_MS) { ses.progAt = 0; handleError('NETWORK_STALLED'); }
      }, 1000);
    }
  }

  function startEngine() {
    if (!ses) return;
    if (av && !ses.html) openAv(); else openHtml();
  }

  function onProgress(posMs) {
    if (!ses) return;
    if (posMs > 0) {
      if (!ses.played) { ses.played = true; ses.okSince = posMs; ses.progAt = Date.now(); }
      if (posMs !== ses.pos) ses.progAt = Date.now();
      ses.pos = posMs;
      // Une minute de lecture sans souci depuis la dernière reconnexion : compteur remis à zéro
      if (ses.retries && posMs - ses.okSince > 60000) ses.retries = 0;
    }
  }

  function bufferingStarted(my) {
    if (!ses || !ses.played) return;
    clearTimeout(ses.stallTimer);
    ses.stallTimer = setTimeout(function () { if (my === sid) handleError('NETWORK_STALLED'); }, ses.live ? LIVE_STALL_MS : STALL_MS);
  }
  function bufferingEnded() { if (ses) clearTimeout(ses.stallTimer); }

  function openAv() {
    var my = ++sid, url = ses.url;
    objEl.style.display = 'block';
    try {
      av.open(url);
      av.setListener({
        onbufferingstart: function () { if (my !== sid) return; setState('buffering'); bufferingStarted(my); },
        onbufferingcomplete: function () { if (my !== sid) return; bufferingEnded(); if (state !== 'paused') setState('playing'); },
        oncurrentplaytime: function (t) { if (my !== sid) return; onProgress(t); emit('onTime', { pos: t, dur: safeDuration() }); },
        onstreamcompleted: function () { if (my !== sid) return; if (ses && ses.live) { handleError('NETWORK_STALLED'); return; } setState('idle'); emit('onEnd'); },
        onerror: function (e) { if (my === sid) handleError(String(e)); },
        onevent: function () {}
      });
      applyRect();
      try { av.setStreamingProperty('ADAPTIVE_INFO', 'BITRATES=AUTO'); } catch (e) {}
      av.prepareAsync(function () {
        if (my !== sid) return;
        applyRect();
        fixAudio();
        var go = function () { if (my !== sid) return; try { av.play(); } catch (e) {} setState('playing'); };
        if (ses.resumeAt > 0 && !ses.live) {
          var at = ses.resumeAt; ses.resumeAt = 0;
          try { av.seekTo(Math.floor(at), go, go); } catch (e) { go(); }
        } else go();
      }, function (e) { if (my === sid) handleError(String(e)); });
    } catch (e) {
      handleError(String(e));
    }
  }

  function openHtml() {
    var my = ++sid;
    vidEl.style.display = 'block';
    applyRect();
    vidEl.onplaying = function () { if (my !== sid) return; bufferingEnded(); setState('playing'); };
    vidEl.onwaiting = function () { if (my !== sid) return; setState('buffering'); bufferingStarted(my); };
    vidEl.ontimeupdate = function () {
      if (my !== sid) return;
      onProgress(vidEl.currentTime * 1000);
      emit('onTime', { pos: vidEl.currentTime * 1000, dur: (vidEl.duration || 0) * 1000 });
    };
    vidEl.onended = function () { if (my !== sid) return; if (ses && ses.live) { handleError('NETWORK_STALLED'); return; } setState('idle'); emit('onEnd'); };
    vidEl.onerror = function () { if (my === sid) handleError('MEDIA_ERR_' + (vidEl.error ? vidEl.error.code : '?')); };
    vidEl.onloadedmetadata = function () {
      if (my !== sid || !ses || !(ses.resumeAt > 0) || ses.live) return;
      try { vidEl.currentTime = ses.resumeAt / 1000; } catch (e) {}
      ses.resumeAt = 0;
    };
    vidEl.src = ses.url;
    var p = vidEl.play();
    if (p && p.catch) p.catch(function () {});
  }

  /* ------------------------------------------------------------------ 2 + 3. Erreurs : autre lecteur, reconnexion */
  function isFormatError(x) { return /NOT_SUPPORTED|UNSUPPORTED|INVALID_FORMAT|CODEC|MEDIA_ERR_3|MEDIA_ERR_4/.test(x); }
  function isNetworkError(x) { return /CONNECTION|NETWORK|TIMEOUT|STALLED|MEDIA_ERR_2/.test(x); }

  function handleError(err) {
    if (!ses) return;
    var x = String(err || '').toUpperCase();
    // 2. AVPlay refuse le format : essai avec le second lecteur de la télé
    if (av && !ses.html && !ses.played && isFormatError(x)) {
      var info = describe();
      ses.html = true;
      closeEngines();
      emit('onNotice', { type: 'engine2', info: info });
      ses.firstError = { err: String(err), info: info };
      openHtml();
      return;
    }
    // 3. Coupure en cours de lecture : reconnexion et reprise
    if (ses.played && isNetworkError(x) && ses.retries < maxRetries()) {
      ses.retries++;
      var n = ses.retries;
      ses.resumeAt = ses.live ? 0 : ses.pos;
      ses.okSince = ses.pos;
      ses.played = false;
      ses.wasPlaying = true;
      closeEngines();
      setState('buffering');
      emit('onNotice', { type: 'reconnect', attempt: n, max: maxRetries() });
      ses.retryTimer = setTimeout(function () { if (ses && currentUrl === ses.url) startEngine(); }, ses.live ? 1000 : 2000 * Math.pow(2, n - 1));
      return;
    }
    // Pendant une reconnexion, l'échec d'ouverture compte comme un nouvel essai
    if (ses.wasPlaying && !ses.played && isNetworkError(x) && ses.retries < maxRetries()) {
      ses.played = true;
      handleError(err);
      return;
    }
    var detail = describe();
    if (ses.firstError) { err = ses.firstError.err; detail = ses.firstError.info || detail; }
    clearTimeout(ses.stallTimer);
    setState('idle');
    emit('onError', String(err), detail);
  }

  function safeDuration() { try { return (av && !(ses && ses.html)) ? av.getDuration() : (vidEl.duration || 0) * 1000; } catch (e) { return 0; } }
  function position() { try { return (av && !(ses && ses.html)) ? av.getCurrentTime() : vidEl.currentTime * 1000; } catch (e) { return 0; } }
  function useAv() { return av && !(ses && ses.html); }

  function pause() {
    if (state !== 'playing' && state !== 'buffering') return;
    try { if (useAv()) av.pause(); else vidEl.pause(); } catch (e) {}
    if (ses) clearTimeout(ses.stallTimer);
    setState('paused');
  }
  function resume() {
    if (state !== 'paused') return;
    try { if (useAv()) av.play(); else vidEl.play(); } catch (e) {}
    setState('playing');
  }
  function toggle() { if (state === 'paused') resume(); else pause(); }

  /** Avance / recule de deltaMs (films et séries). */
  function seekBy(deltaMs) {
    var target = Math.max(0, position() + deltaMs);
    var dur = safeDuration();
    if (dur > 0) target = Math.min(target, dur - 2000);
    try {
      if (useAv()) av.seekTo(Math.floor(target), function () {}, function () {});
      else vidEl.currentTime = target / 1000;
    } catch (e) {}
  }

  /** Va à la position absolue targetMs (films et séries). */
  function seekTo(targetMs) {
    var target = Math.max(0, targetMs);
    var dur = safeDuration();
    if (dur > 0) target = Math.min(target, dur - 2000);
    try {
      if (useAv()) av.seekTo(Math.floor(target), function () {}, function () {});
      else vidEl.currentTime = target / 1000;
    } catch (e) {}
  }

  /** Pistes audio et sous-titres (AVPlay uniquement). */
  function tracks() {
    if (!useAv()) return { audio: [], text: [] };
    var res = { audio: [], text: [] };
    try {
      (av.getTotalTrackInfo() || []).forEach(function (t) {
        var extra = extraOf(t);
        var lang = extra.language || extra.track_lang || '';
        var codec = codecName(fourccOf(t));
        if (t.type === 'AUDIO') res.audio.push({ index: t.index, lang: lang, extra: extra, codec: codec, unsupported: BAD_AUDIO.test(fourccOf(t)) });
        if (t.type === 'TEXT') res.text.push({ index: t.index, lang: lang, extra: extra });
      });
    } catch (e) {}
    return res;
  }
  function selectTrack(type, index) { try { if (useAv()) av.setSelectTrack(type, index); } catch (e) {} }
  function subtitlesOff(off) { try { if (useAv()) av.setSilentSubtitle(!!off); } catch (e) {} }

  // La télé suspend l'appli (touche Home) : on arrête proprement la vidéo
  document.addEventListener('visibilitychange', function () {
    if (!useAv()) return;
    if (document.hidden && state !== 'idle') { try { av.suspend(); } catch (e) {} }
    else if (!document.hidden && currentUrl) { try { av.restore(); } catch (e) {} }
  });

  if (typeof I18N !== 'undefined') I18N.add({ fr: { pl_video: 'vidéo', pl_audio: 'son' }, en: { pl_video: 'video', pl_audio: 'audio' } });

  return { play: play, stop: stop, pause: pause, resume: resume, toggle: toggle, seekBy: seekBy, seekTo: seekTo, setRect: setRect,
    position: position, duration: safeDuration, tracks: tracks, selectTrack: selectTrack, subtitlesOff: subtitlesOff,
    describe: describe, codecName: codecName, streamInfo: streamInfo, bitrate: bitrate, setFormat: setFormat, getFormat: getFormat,
    _simulate: function (err) { handleError(err); },   // tests : simuler une panne (coupure, format refusé)
    get state() { return state; }, get url() { return currentUrl; }, native: !!av };
})();

;
/* Life Player · navigation à la télécommande.
   Une « zone » = un élément simple (classe .focusable) ou un composant (liste, grille) qui gère ses propres flèches.
   Les flèches passent d'une zone à la plus proche dans la direction demandée. */
var Nav = (function () {
  'use strict';
  var scope = null;        // conteneur actif (écran ou fenêtre)
  var zones = [];          // zones complexes enregistrées
  var current = null;      // zone ou élément ayant le focus
  var memory = {};         // dernier focus par écran

  /** Zone simple autour d'un élément .focusable */
  function simple(el) {
    return {
      el: el, simple: true,
      rect: function () { return el.getBoundingClientRect(); },
      focus: function () { el.classList.add('focused'); scrollIntoView(el); },
      blur: function () { el.classList.remove('focused'); },
      key: function (k) {
        if (k === 'enter') { el.dispatchEvent(new CustomEvent('select')); return true; }
        if (k === 'long') { el.dispatchEvent(new CustomEvent('longselect')); return true; }
        return false;
      }
    };
  }

  /** Fait défiler un conteneur .vscroll pour garder l'élément visible */
  function scrollIntoView(el) {
    var p = el.parentElement;
    while (p && p !== scope && !p.classList.contains('vscroll')) p = p.parentElement;
    if (!p || p === scope) return;
    var er = el.getBoundingClientRect(), pr = p.getBoundingClientRect();
    if (er.bottom > pr.bottom - 10) p.scrollTop += er.bottom - pr.bottom + 30;
    else if (er.top < pr.top + 10) p.scrollTop -= pr.top - er.top + 30;
  }

  function visible(el) {
    if (!el.isConnected) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function candidates() {
    var list = [];
    if (!scope) return list;
    zones.forEach(function (z) { if (scope.contains(z.el) && visible(z.el) && !z.disabled) list.push(z); });
    U.$all('.focusable', scope).forEach(function (el) {
      if (!visible(el) || el.classList.contains('disabled')) return;
      // éléments à l'intérieur d'une zone complexe : gérés par la zone
      for (var i = 0; i < zones.length; i++) if (zones[i].el.contains(el)) return;
      list.push(el._zone || (el._zone = simple(el)));
    });
    return list;
  }

  function set(z) {
    if (current === z) return;
    if (current) current.blur();
    current = z;
    if (z) { z.focus(); if (z.onFocus) z.onFocus(); }
  }

  /** Zone la plus proche dans la direction donnée */
  function move(dir) {
    if (!current) { var c0 = candidates(); if (c0.length) set(c0[0]); return; }
    var from = current.rect();
    var fx = (from.left + from.right) / 2, fy = (from.top + from.bottom) / 2;
    var best = null, bestScore = Infinity;
    candidates().forEach(function (z) {
      if (z === current) return;
      // ◀ / ▶ vers une liste : on vise la colonne entière, pas seulement sa ligne choisie
      var r = (dir === 'left' || dir === 'right') && z.area ? z.area() : z.rect();
      var x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2;
      var dx = x - fx, dy = y - fy, main, cross, overlap;
      if (dir === 'left') { if (r.right > from.left + 4) return; main = from.left - r.right; cross = Math.abs(dy); overlap = r.bottom > from.top && r.top < from.bottom; }
      if (dir === 'right') { if (r.left < from.right - 4) return; main = r.left - from.right; cross = Math.abs(dy); overlap = r.bottom > from.top && r.top < from.bottom; }
      if (dir === 'up') { if (r.bottom > from.top + 4) return; main = from.top - r.bottom; cross = Math.abs(dx); overlap = r.right > from.left && r.left < from.right; }
      if (dir === 'down') { if (r.top < from.bottom - 4) return; main = r.top - from.bottom; cross = Math.abs(dx); overlap = r.right > from.left && r.left < from.right; }
      var score = main + cross * (overlap ? 0.3 : 2.5);
      if (score < bestScore) { bestScore = score; best = z; }
    });
    if (best) set(best);
  }

  /** Touche reçue de l'appli : renvoie true si traitée */
  function handle(k) {
    if (current && !scope.contains(current.el)) current = null;
    if (current && current.key && current.key(k)) return true;
    if (k === 'left' || k === 'right' || k === 'up' || k === 'down') { move(k); return true; }
    return false;
  }

  /** Change de conteneur actif. focusEl : élément ou zone à sélectionner d'abord. */
  function setScope(el, focusEl) {
    if (current) current.blur();
    current = null;
    scope = el;
    zones = zones.filter(function (z) { return z.el.isConnected; });
    if (focusEl) focus(focusEl);
    else { var c = candidates(); if (c.length) set(c[0]); }
  }

  function focus(target) {
    if (!target) return;
    if (target.key && target.el) { set(target); return; }
    for (var i = 0; i < zones.length; i++) if (zones[i].el === target || zones[i].el.contains(target)) { set(zones[i]); return; }
    set(target._zone || (target._zone = simple(target)));
  }

  function register(zone) { zones.push(zone); return zone; }
  /** Oublie une zone remplacée sans changer d'écran (sinon elle reste en mémoire jusqu'au prochain écran). */
  function unregister(zone) { var i = zones.indexOf(zone); if (i >= 0) zones.splice(i, 1); if (current === zone) current = null; }

  return {
    register: register, unregister: unregister, setScope: setScope, focus: focus, handle: handle, move: move,
    get current() { return current; }, get scope() { return scope; }, memory: memory
  };
})();

;
/* Life Player · composants d'interface réutilisables */
var UI = (function () {
  'use strict';
  var el = U.el;

  /** En-tête : logo, nom, rubrique, expiration et heure */
  function header(section, right) {
    var clock = el('div.clock', { text: U.hhmm(Date.now()) });
    // Comme Android : « Playlist <nom>   Accès <état> » à droite de l'en-tête
    if (right === undefined) {
      try {
        var pl = (typeof Api !== 'undefined' && App.state.source) ? Api.label(App.state.source) : '';
        var acc = (typeof Panel !== 'undefined' && Panel.label) ? Panel.label() : '';
        right = el('div.hinfo', null, [
          pl ? el('span.k', { text: T('ho_bar_playlist') }) : null, pl ? el('span.v', { text: pl }) : null,
          acc ? el('span.k', { text: T('ho_bar_access') }) : null, acc ? el('span.a', { text: acc }) : null
        ]);
      } catch (e) { right = null; }
    }
    var h = el('div.header', null, [
      el('img.mark', { src: 'img/logo_mark.png', alt: '' }),
      el('img.word', { src: 'img/logo_word.png', alt: 'Life Player' }),
      section ? el('div.section', { text: section }) : null,
      el('div.spacer'),
      right || null,
      clock
    ]);
    h._timer = setInterval(function () { if (!clock.isConnected) clearInterval(h._timer); else clock.textContent = U.hhmm(Date.now()); }, 20000);
    return h;
  }

  function button(text, icon, opts) {
    opts = opts || {};
    var b = el('div.btn.focusable' + (opts.primary ? '.primary' : '') + (icon === '▶' ? '.ic-play' : ''), null, [icon ? el('span.ic', { text: icon }) : null, el('span.t', { text: text })]);
    if (opts.onSelect) b.addEventListener('select', opts.onSelect);
    if (opts.id) b.id = opts.id;
    return b;
  }

  function tab(icon, label, count, selected, onSelect) {
    var t = el('div.tab.focusable' + (selected ? '.selected' : ''), null, [
      icon ? el('span', { text: icon }) : null, el('span', { text: label }),
      count !== null && count !== undefined ? el('span.count', { text: String(count) }) : null
    ]);
    t.addEventListener('select', onSelect);
    return t;
  }

  function message(text, cls) { return el('div.message' + (cls ? '.' + cls : ''), { text: text }); }
  function chip(text, hl) { return el('span.chip' + (hl ? '.hl' : ''), { text: text }); }

  var toastTimer = null;
  function toast(text, ms) {
    var t = U.$('#toast');
    t.textContent = text; t.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.style.display = 'none'; }, ms || 3500);
  }

  /* ------------------------------------------------------------------ Liste virtuelle
     Affiche seulement les lignes visibles : fluide même avec des milliers de chaînes. */
  function VList(o) {
    var self = this;
    var root = el('div.vlist', { style: { position: 'relative', overflow: 'hidden', height: o.height + 'px' } });
    var items = o.items || [], index = Math.max(0, Math.min(o.index || 0, items.length - 1)), top = 0, focused = false;
    var rowH = o.rowH || 88;
    this.el = root;
    this.selectedId = o.selectedId;

    function draw() {
      var h = o.height;
      var y = index * rowH;
      if (y < top) top = y;
      if (y + rowH > top + h) top = y + rowH - h;
      top = Math.max(0, Math.min(top, Math.max(0, items.length * rowH - h)));
      root.innerHTML = '';
      var first = Math.floor(top / rowH), last = Math.min(items.length - 1, Math.ceil((top + h) / rowH));
      for (var i = first; i <= last; i++) {
        var row = o.render(items[i], i, { focused: focused && i === index, selected: self.selectedId !== undefined && o.idOf && o.idOf(items[i]) === self.selectedId });
        row.style.position = 'absolute'; row.style.left = '0'; row.style.right = '0';
        row.style.top = (i * rowH - top) + 'px'; row.style.height = (rowH - 6) + 'px';
        root.appendChild(row);
      }
      if (!items.length && o.empty) root.appendChild(o.empty());
    }

    this.setItems = function (list, keepIndex) {
      items = list || [];
      if (!keepIndex) { index = 0; top = 0; }
      index = Math.max(0, Math.min(index, items.length - 1));
      draw();
    };
    this.setIndex = function (i) { index = Math.max(0, Math.min(i, items.length - 1)); draw(); };
    this.item = function () { return items[index]; };
    this.redraw = draw;
    Object.defineProperty(this, 'index', { get: function () { return index; } });
    Object.defineProperty(this, 'items', { get: function () { return items; } });

    this.rect = function () {
      var r = root.getBoundingClientRect();
      var y = r.top + index * rowH - top;
      return { left: r.left, right: r.right, top: y, bottom: y + rowH, width: r.width, height: rowH };
    };
    // Hauteur visible de toute la liste : sert à ◀ / ▶ depuis une colonne voisine (sinon une icône de la barre latérale à la même hauteur l'emportait)
    this.area = function () { return root.getBoundingClientRect(); };
    this.focus = function () { focused = true; draw(); if (o.onFocus && items[index]) o.onFocus(items[index], index); };
    this.blur = function () { focused = false; draw(); };
    this.key = function (k) {
      if (!items.length) return false;
      var page = Math.max(1, Math.floor(o.height / rowH) - 1);
      var old = index;
      if (k === 'down') { if (index >= items.length - 1) return false; index++; }
      else if (k === 'up') { if (index <= 0) return false; index--; }
      else if (k === 'pagedown') index = Math.min(items.length - 1, index + page);
      else if (k === 'pageup') index = Math.max(0, index - page);
      else if (k === 'enter') { if (o.onSelect) o.onSelect(items[index], index); return true; }
      else if (k === 'long') { if (o.onLong) o.onLong(items[index], index); return true; }
      else return false;
      if (old !== index) { draw(); if (o.onFocus) o.onFocus(items[index], index); }
      return true;
    };
    draw();
    Nav.register(this);
  }

  /* ------------------------------------------------------------------ Grille virtuelle (affiches) */
  function VGrid(o) {
    var self = this;
    var root = el('div.vgrid', { style: { position: 'relative', overflow: 'hidden', height: o.height + 'px', width: o.width + 'px' } });
    var items = o.items || [], index = 0, top = 0, focused = false;
    var cols = o.cols, cw = o.cellW, ch = o.cellH;
    var cells = {};   // affiches affichées, par position
    this.el = root;

    function scrollTop() {
      var row = Math.floor(index / cols), y = row * ch, t = top;
      if (y < t) t = y;
      if (y + ch > t + o.height) t = y + ch - o.height;
      return Math.max(0, t);
    }
    function draw() {
      top = scrollTop();
      root.innerHTML = '';
      cells = {};
      var firstRow = Math.floor(top / ch), lastRow = Math.ceil((top + o.height) / ch);
      for (var r = firstRow; r <= lastRow; r++) {
        for (var c = 0; c < cols; c++) {
          var i = r * cols + c;
          if (i >= items.length) break;
          var cell = o.render(items[i], i, { focused: focused && i === index });
          cell.style.position = 'absolute';
          cell.style.left = (c * cw + 10) + 'px';
          cell.style.top = (r * ch - top + 12) + 'px';
          cells[i] = cell;
          root.appendChild(cell);
        }
      }
      if (!items.length && o.empty) root.appendChild(o.empty());
    }
    this.setItems = function (list) { items = list || []; index = 0; top = 0; draw(); };
    this.item = function () { return items[index]; };
    this.redraw = draw;
    Object.defineProperty(this, 'index', { get: function () { return index; } });
    this.setIndex = function (i) { index = Math.max(0, Math.min(i, items.length - 1)); draw(); };
    this.rect = function () {
      var r = root.getBoundingClientRect();
      var x = r.left + (index % cols) * cw, y = r.top + Math.floor(index / cols) * ch - top;
      return { left: x, right: x + cw, top: y, bottom: y + ch, width: cw, height: ch };
    };
    this.focus = function () { focused = true; draw(); if (o.onFocus && items[index]) o.onFocus(items[index], index); };
    this.blur = function () { focused = false; draw(); };
    this.key = function (k) {
      if (!items.length) return false;
      var old = index;
      if (k === 'right') { if (index % cols === cols - 1 || index >= items.length - 1) return false; index++; }
      else if (k === 'left') { if (index % cols === 0) return false; index--; }
      else if (k === 'down') { if (index + cols >= items.length) { if (Math.floor(index / cols) === Math.floor((items.length - 1) / cols)) return false; index = items.length - 1; } else index += cols; }
      else if (k === 'up') { if (index < cols) return false; index -= cols; }
      else if (k === 'pagedown') index = Math.min(items.length - 1, index + cols * 2);
      else if (k === 'pageup') index = Math.max(0, index - cols * 2);
      else if (k === 'enter') { if (o.onSelect) o.onSelect(items[index], index); return true; }
      else if (k === 'long') { if (o.onLong) o.onLong(items[index], index); return true; }
      else return false;
      if (old !== index) {
        // Sans défilement : on déplace seulement le cadre doré au lieu de redessiner toutes les affiches
        if (focused && scrollTop() === top && cells[old] && cells[index]) {
          cells[old].classList.remove('focused'); cells[index].classList.add('focused');
        } else draw();
        if (o.onFocus) o.onFocus(items[index], index);
      }
      return true;
    };
    draw();
    Nav.register(this);
  }

  /** Affiche de film / série */
  function poster(item, st, fav) {
    var t = U.splitTitle(item.name);
    var img = el('div.img', item.logo ? { style: { backgroundImage: 'url("' + item.logo.replace(/"/g, '%22') + '")' } } : { text: (t.title || '?').slice(0, 2).toUpperCase() });
    // Comme Android : note « ★ 8 » en haut à gauche, cœur dans un carré en haut à droite, langue en bas à gauche
    if (item.rating && Number(item.rating) > 0) img.appendChild(el('span.rating', { text: '★ ' + Math.round(Number(item.rating)) }));
    img.appendChild(el('span.fav' + (fav ? '.on' : ''), { text: fav ? '♥' : '♡' }));
    // Langue / pays du fournisseur (« NL| … ») : petite étiquette sur l'affiche, titre propre dessous
    if (t.tag) img.appendChild(el('span.lang', { text: t.tag }));
    return el('div.poster' + (st.focused ? '.focused' : ''), null, [img, el('div.title', { text: t.title })]);
  }

  /** Ligne de chaîne : logo, nom, numéro */
  function channelRow(item, i, st, opts) {
    opts = opts || {};
    var logo = el('div.logo', null, [item.logo ? el('img', { src: item.logo, onerror: function () { this.remove(); } }) : (U.splitTitle(item.name).title || '?').slice(0, 2).toUpperCase()]);
    return el('div.row-item' + (st.focused ? '.focused' : '') + (st.selected ? '.selected' : ''), null, [
      logo,
      el('div', { style: { flex: '1', minWidth: '0' } }, [
        el('div.ellipsis', null, [U.splitTitle(item.name).tag ? el('span.ctag', { text: U.splitTitle(item.name).tag }) : null, el('span', { text: U.splitTitle(item.name).title })]),
        opts.sub ? el('div.ellipsis.muted', { text: opts.sub, style: { fontSize: '20px' } }) : null
      ]),
      opts.fav ? el('span', { text: '★', style: { color: st.focused ? 'var(--on-accent)' : 'var(--accent)', fontSize: '28px' } }) : null,
      el('span.num', { text: String(i + 1) })
    ]);
  }

  /** Ligne de catégorie */
  /** Ligne de catégorie. warn (facultatif) : courte alerte affichée en rouge à la place du total. */
  function categoryRow(label, count, st, warn) {
    // Comme Android : nom sur une ligne, nombre à droite (doré quand le groupe est ouvert)
    var sub = warn ? el('div.ellipsis', { text: '⚠ ' + warn, style: { fontSize: '20px', marginTop: '4px', fontWeight: '700', color: st.focused ? '#a3001b' : 'var(--danger)' } }) : null;
    var hasCount = count !== null && count !== undefined;
    return el('div.row-item.cat-row' + (st.focused ? '.focused' : '') + (st.selected ? '.selected' : ''), { style: { opacity: warn && !st.focused ? '.75' : '1' } }, [
      el('div', { style: { flex: '1', minWidth: '0' } }, [el('div.ellipsis.cat-name', { text: label }), sub]),
      hasCount ? el('span.cat-count', { text: String(count) }) : null
    ]);
  }

  /** Fenêtre de confirmation premium. opts (facultatif) : { sub: texte secondaire, logo: true pour le logo Life Player } */
  function confirm(text, yesLabel, onYes, opts) {
    opts = opts || {};
    var ov = U.$('#overlay');
    var prevScope = Nav.scope, prevFocus = Nav.current;
    var bg = el('div.dialog-bg.lux-bg');
    function close() { bg.remove(); App.popKeys(); Nav.setScope(prevScope, prevFocus); }
    var yes = button(yesLabel, null, { primary: true, onSelect: function () { close(); onYes(); } });
    var no = button(T('cancel'), null, { onSelect: close });
    var badge = opts.logo
      ? el('div.lux-badge', null, [el('img', { src: 'img/logo_mark.png', alt: '' })])
      : el('div.lux-badge.lux-q', { text: '?' });
    bg.appendChild(el('div.dialog.lux', null, [
      el('div.lux-line'),
      badge,
      el('div.lux-title', { text: text }),
      opts.sub ? el('div.lux-sub', { text: opts.sub }) : null,
      el('div.lux-actions', null, [yes, no])
    ]));
    ov.appendChild(bg);
    App.pushKeys(function (k) { if (k === 'back') { close(); return true; } return false; });
    Nav.setScope(bg, yes);
  }

  /** Image QR code (bibliothèque qrcode-generator, si présente) */
  function qr(text, size) {
    var box = el('div', { style: { width: size + 'px', height: size + 'px', background: '#fff', borderRadius: '12px', padding: '10px' } });
    try {
      if (typeof qrcode !== 'undefined') {
        var q = qrcode(0, 'M'); q.addData(text); q.make();
        box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
        var svg = box.querySelector('svg'); if (svg) { svg.style.width = '100%'; svg.style.height = '100%'; }
      }
    } catch (e) {}
    return box;
  }

  I18N.add({ fr: { ui_total: 'Total : {n}' }, en: { ui_total: 'Total: {n}' } });

  /**
   * Fenêtre vidéo : sur la télé, la vidéo est dessinée SOUS la page. Tout fond opaque au-dessus la cache
   * (on n'entend que le son). Le fond de l'écran est donc mis dans un calque à part, percé à l'endroit
   * de la vidéo (rect {x,y,w,h} en pixels 1920×1080 ; null = refermer).
   */
  function videoHole(layer, r) {
    var v = 'none';
    if (r) {
      var X = r.x + 'px', Y = r.y + 'px', X2 = (r.x + r.w) + 'px', Y2 = (r.y + r.h) + 'px';
      v = 'polygon(0 0, 1920px 0, 1920px 1080px, 0 1080px, 0 ' + Y + ', ' + X + ' ' + Y + ', ' + X + ' ' + Y2 + ', ' +
        X2 + ' ' + Y2 + ', ' + X2 + ' ' + Y + ', ' + X + ' ' + Y + ', 0 ' + Y + ')';
    }
    layer.style.webkitClipPath = v;
    layer.style.clipPath = v;
  }

  return { header: header, button: button, tab: tab, message: message, chip: chip, toast: toast,
    VList: VList, VGrid: VGrid, poster: poster, channelRow: channelRow, categoryRow: categoryRow, confirm: confirm, qr: qr,
    videoHole: videoHole };
})();

;
/* Life Player · cœur de l'appli : écrans, touches de la télécommande, catalogues, favoris, panel. */
var App = (function () {
  'use strict';
  var screens = {};            // nom → { render(params) → élément, key?(k) → bool, leave?() }
  var stack = [];              // historique { name, params, focus }
  var cur = null;              // écran affiché { name, params, def, el }
  var keyStack = [];           // gestionnaires prioritaires (fenêtres)

  var state = {
    source: U.store.get('source', null),
    provider: null,
    catalogs: {},              // live|movie|series → { loading, data, error, promise }
    favorites: [],
    epg: {},                   // id chaîne → { at, list }
    details: {},
    expiry: null
  };
  state.provider = Api.provider(state.source);

  /* Favoris rangés PAR PLAYLIST (les radios favorites restent communes, clé à part). */
  function favStoreKey(src) {
    if (!src) return null;
    var id = src.type === 'xtream' ? 'x|' + String(src.server || '').replace(/\/+$/, '') + '|' + src.user : 'm|' + src.url;
    var h = 0;
    for (var i = 0; i < id.length; i++) { h = ((h << 5) - h + id.charCodeAt(i)) | 0; }
    return 'favorites_' + (h >>> 0).toString(16);
  }
  function loadFavorites() {
    var key = favStoreKey(state.source);
    if (!key) return [];
    // Anciennes versions : une seule liste, confiée à la playlist en cours
    var old = U.store.get('favorites', null);
    if (old && !U.store.get(key, null)) { U.store.set(key, old); U.store.del('favorites'); }
    return U.store.get(key, []) || [];
  }
  function saveFavorites() {
    favLen = -1;   // index des favoris à refaire
    var key = favStoreKey(state.source);
    if (key) U.store.set(key, state.favorites);
  }
  state.favorites = loadFavorites();

  /* ------------------------------------------------------------------ Écrans */
  function register(name, def) { screens[name] = def; }

  function show(entry) {
    if (cur && cur.def.leave) try { cur.def.leave(); } catch (e) {}
    var root = U.$('#screen');
    root.innerHTML = '';
    U.$('#overlay').innerHTML = '';
    keyStack = [];
    var def = screens[entry.name], node;
    try {
      node = def.render(entry.params || {}, entry);
      if (!node) throw new Error('écran vide');
    } catch (e) {
      // Un écran qui plante au dessin : retour à l'accueil plutôt qu'un écran noir
      try { console.error('écran ' + entry.name, e); } catch (x) {}
      cur = null;
      var back = state.source ? 'home' : 'setup';
      if (entry.name !== back && screens[back]) { stack = []; UI.toast(T('app_screen_error'), 4000); show({ name: back }); return; }
      def = { key: function () { return false; } };
      node = U.el('div', { text: T('app_screen_error'), style: { padding: '200px 160px', fontSize: '40px', color: '#fff' } });
    }
    root.appendChild(node);
    cur = { name: entry.name, params: entry.params, def: def, el: node, entry: entry };
    applyTheme();
    Nav.setScope(node, entry.focus || (def.firstFocus ? def.firstFocus() : null));
  }

  /* Thème : 0 = « Noir & Or », 1 = « Diamant améthyste » (comme Android ; l'accueil garde toujours Noir & Or),
     2 = « Noir & Bleu électrique » (partout, accueil et logo compris ; couleurs converties au démarrage, voir util.js) */
  function theme() { var v = U.store.get('ui_theme', 0); return v === 2 || v === 3 ? v : 0; }
  /** Option Diamant (matelassé en pointes de diamant), valable avec le violet comme avec le bleu ; l'accueil n'en a pas */
  function diamond() { return !!U.store.get('lp_diamond', false); }
  function setDiamond(on) { U.store.set('lp_diamond', !!on); applyTheme(); }
  function zellige3d() { return !!U.store.get('lp_zellige3d', false); }
  function setZellige3d(on) { U.store.set('lp_zellige3d', !!on); }
  function applyTheme() {
    // Dégradés argent / graphite des icônes du thème Diamant (ajoutés ici : index.html installé sur la télé ne change pas)
    if (!document.getElementById('lpSilver')) {
      var d = document.createElement('div');
      d.innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
        '<linearGradient id="lpSilver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#d4cedc"/><stop offset=".7" stop-color="#8e879a"/><stop offset="1" stop-color="#e9e5ee"/></linearGradient>' +
        '<radialGradient id="lpGraphite"><stop offset="0" stop-color="#3a3042"/><stop offset="1" stop-color="#141018"/></radialGradient></defs></svg>';
      document.body.insertBefore(d.firstChild, document.body.firstChild);
    }
    document.body.classList.toggle('lp-diamond', diamond() && !(cur && cur.name === 'home'));
    document.body.classList.toggle('lp-blue', theme() === 2);
    document.body.classList.toggle('lp-zellige', theme() === 3);
  }
  function setTheme(v) {
    if (v === 1) { U.store.set('lp_diamond', true); v = 0; }
    v = v === 2 || v === 3 ? v : 0;
    var was = theme();
    U.store.set('ui_theme', v);
    // Le thème bleu est appliqué au démarrage : on relance l'interface (en revenant aux Réglages) pour l'activer ou le retirer
    if (was !== v) { try { sessionStorage.setItem('lpOpenSettings', '1'); } catch (e) {} location.reload(); return; }
    applyTheme();
  }

  /** Ouvre un écran (replace = remplace l'écran actuel dans l'historique) */
  function go(name, params, replace) {
    if (cur && !replace) stack.push({ name: cur.name, params: cur.params, state: cur.def.saveState ? cur.def.saveState() : null });
    show({ name: name, params: params || {} });
  }

  function back() {
    var prev = stack.pop();
    if (!prev) { askExit(); return; }
    if (cur && cur.def.leave) try { cur.def.leave(); } catch (e) {}
    cur = null;
    var e = { name: prev.name, params: prev.params || {}, restore: prev.state };
    show(e);
  }

  function home() { stack = []; if (cur && cur.def.leave) try { cur.def.leave(); } catch (e) {} cur = null; show({ name: 'home', params: {} }); }

  /** Ferme l'appli. Chaque étape est protégée : un lecteur qui refuse de s'arrêter ou une API
      absente ne doit jamais empêcher la sortie. Si la télé ne ferme pas, on masque l'appli. */
  function exitApp() {
    try { Player.stop(); } catch (e) {}
    var app = null;
    try { app = tizen.application.getCurrentApplication(); } catch (e) {}
    try { if (app) { app.exit(); return; } } catch (e) {}
    try { if (app) { app.hide(); return; } } catch (e) {}
    try { window.close(); } catch (e) {}
  }

  function askExit() {
    UI.confirm(T('app_exit_q'), T('app_exit'), exitApp, { logo: true, sub: T('app_exit_sub') });
  }

  /* ------------------------------------------------------------------ Touches */
  var KEYS = { 37: 'left', 38: 'up', 39: 'right', 40: 'down', 13: 'enter', 10009: 'back', 8: 'back', 27: 'back',
    415: 'play', 19: 'pause', 10252: 'playpause', 413: 'stop', 412: 'rewind', 417: 'forward',
    427: 'chup', 428: 'chdown', 33: 'pageup', 34: 'pagedown', 457: 'info', 10073: 'chlist',
    403: 'red', 404: 'green', 405: 'yellow', 406: 'blue' };
  for (var d = 0; d <= 9; d++) { KEYS[48 + d] = 'digit' + d; KEYS[96 + d] = 'digit' + d; }

  function registerTvKeys() {
    try {
      var wanted = ['MediaPlayPause', 'MediaPlay', 'MediaPause', 'MediaStop', 'MediaRewind', 'MediaFastForward',
        'ChannelUp', 'ChannelDown', 'Info', 'ChannelList', 'ColorF0Red', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue',
        '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
      wanted.forEach(function (k) { try { tizen.tvinputdevice.registerKey(k); } catch (e) {} });
    } catch (e) { /* pas sur une télé */ }
  }

  function dispatch(k) {
    for (var i = keyStack.length - 1; i >= 0; i--) if (keyStack[i](k)) return;
    if (cur && cur.def.key && cur.def.key(k)) return;
    if (Nav.handle(k)) return;
    if (k === 'back') back();
  }

  // OK : appui court = choisir, appui long (0,6 s) = favori
  var okDown = 0, okLong = false, okTimer = null;
  document.addEventListener('keydown', function (ev) {
    // Scène de démarrage : n'importe quelle touche la passe
    if (introOn) { ev.preventDefault(); if (KEYS[ev.keyCode] === 'back' || KEYS[ev.keyCode] === 'enter') { okDown = 0; } endIntro(); return; }
    // Champ de saisie actif : le clavier de la télé gère les touches ; « Terminé » / Retour le referme
    var a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA')) {
      if (ev.keyCode === 65376 || ev.keyCode === 65385 || ev.keyCode === 10009 || ev.keyCode === 13 || ev.keyCode === 27 ||
          ((ev.keyCode === 38 || ev.keyCode === 40) && !U.onTizen())) {
        ev.preventDefault();
        a.blur();
        if (ev.keyCode === 38 || ev.keyCode === 40) dispatch(ev.keyCode === 38 ? 'up' : 'down');
      }
      return;
    }
    var k = KEYS[ev.keyCode];
    if (!k) return;
    ev.preventDefault();
    if (k === 'enter') {
      if (okDown) return;              // répétition de la touche maintenue
      okDown = Date.now(); okLong = false;
      okTimer = setTimeout(function () { okLong = true; dispatch('long'); }, 600);
      return;
    }
    dispatch(k);
  });
  document.addEventListener('keyup', function (ev) {
    if (KEYS[ev.keyCode] !== 'enter') return;
    clearTimeout(okTimer);
    if (okDown && !okLong) dispatch('enter');
    okDown = 0;
  });

  function pushKeys(fn) { keyStack.push(fn); }
  function popKeys() { keyStack.pop(); }

  /* ------------------------------------------------------------------ Catalogues */
  /* Listes gardées sur la télé (IndexedDB : trop grosses pour le stockage habituel).
     L'appli s'ouvre tout de suite sur la dernière liste connue ; au-delà de 12 h, mise à jour discrète en arrière-plan.
     Moins de requêtes chez le fournisseur = moins de risque d'être bloqué. */
  var CACHE_FRESH = 12 * 3600000;
  var Cache = (function () {
    var dbp = null;
    function db() {
      if (dbp) return dbp;
      dbp = new Promise(function (resolve, reject) {
        try {
          var r = window.indexedDB.open('lifeplayer', 1);
          r.onupgradeneeded = function () { r.result.createObjectStore('catalogs'); };
          r.onsuccess = function () { resolve(r.result); };
          r.onerror = function () { reject(r.error); };
        } catch (e) { reject(e); }
      });
      return dbp;
    }
    function get(key) {
      return db().then(function (d) {
        return new Promise(function (resolve) {
          var q = d.transaction('catalogs', 'readonly').objectStore('catalogs').get(key);
          q.onsuccess = function () { resolve(q.result || null); };
          q.onerror = function () { resolve(null); };
        });
      }).catch(function () { return null; });
    }
    function put(key, value) {
      return db().then(function (d) {
        try { d.transaction('catalogs', 'readwrite').objectStore('catalogs').put(value, key); } catch (e) {}
      }).catch(function () {});
    }
    function del(prefix) {
      return db().then(function (d) {
        try {
          var st = d.transaction('catalogs', 'readwrite').objectStore('catalogs');
          ['live', 'movie', 'series'].forEach(function (k) { st.delete(prefix + k); });
        } catch (e) {}
      }).catch(function () {});
    }
    return { get: get, put: put, del: del };
  })();
  function cachePrefix() { var k = favStoreKey(state.source); return k ? 'cat_' + k.slice(10) + '_' : null; }
  var forceReload = {}, inflight = {};

  function catalog(kind) {
    var c = state.catalogs[kind];
    if (c && (c.data || c.loading)) return c.promise;
    c = state.catalogs[kind] = { loading: true };
    var prov = state.provider, prefix = cachePrefix(), key = prefix ? prefix + kind : null;
    var force = !!forceReload[kind];
    delete forceReload[kind];
    function fromProvider() {
      // Un téléchargement du même catalogue déjà en cours (ex. « Recharger » pendant le chargement) : on attend celui-là
      var fk = (key || '') + '|' + kind;
      if (inflight[fk] && inflight[fk].prov === prov) return inflight[fk].p;
      var p = prov.load(kind).then(function (data) {
        if (inflight[fk] && inflight[fk].p === p) delete inflight[fk];
        if (key && data && data.items && data.items.length) Cache.put(key, { at: Date.now(), data: data });
        return data;
      }, function (e) { if (inflight[fk] && inflight[fk].p === p) delete inflight[fk]; throw e; });
      inflight[fk] = { prov: prov, p: p };
      return p;
    }
    var cached = key && !force ? Cache.get(key) : Promise.resolve(null);
    c.promise = cached.then(function (hit) {
      if (hit && hit.data && hit.data.items && hit.data.items.length) {
        if (Date.now() - hit.at > CACHE_FRESH) {
          // Ancienne : on l'affiche et on la met à jour discrètement (elle reste si le fournisseur ne répond pas)
          fromProvider().then(function (data) {
            if (state.catalogs[kind] !== c || state.provider !== prov || !data || !data.items || !data.items.length) return;
            // La liste à jour remplace l'ancienne partout : écrans ouverts ensuite ET écran de liste affiché maintenant
            c.data = data; c.promise = Promise.resolve(data);
            refreshListScreen(kind);
          }, function () {});
        }
        return hit.data;
      }
      return fromProvider().catch(function (e) {
        // Fournisseur injoignable après « Recharger » : on se rabat sur la dernière liste gardée
        if (!force || !key) throw e;
        return Cache.get(key).then(function (old) { if (old && old.data) return old.data; throw e; });
      });
    }).then(function (data) {
      c.loading = false; c.data = data; return data;
    }, function (e) {
      c.loading = false; c.error = Net.friendly(e); delete state.catalogs[kind]; throw e;
    });
    return c.promise;
  }

  /** Réaffiche l'écran de liste en cours (même position) quand sa liste vient d'être mise à jour en arrière-plan. */
  function refreshListScreen(kind) {
    // Pas pendant une fenêtre ouverte (elle serait effacée) : la liste à jour servira à la prochaine ouverture
    if (!cur || !cur.def || U.$('#overlay').children.length) return;
    var n = cur.name, p = cur.params || {};
    var uses = kind === 'live' ? (n === 'live' || n === 'guide' || n === 'replay')
      : (n === 'vod' && (p.kind === 'series' ? 'series' : 'movie') === kind);
    if (!uses) return;
    var st = null;
    try { st = cur.def.saveState ? cur.def.saveState() : null; } catch (e) {}
    show({ name: n, params: p, restore: st });
  }

  /** force = « Recharger » : nouvelles listes demandées au fournisseur (sinon les listes gardées servent). */
  function reloadAll(force) {
    state.catalogs = {}; state.epg = {}; state.details = {}; epgPending = {}; epgFailAt = {};
    epgQ.splice(0).forEach(function (j) { j.rej(DROPPED); });   // demandes de guide de l'ancienne liste abandonnées
    epgQ.splice(0).forEach(function (j) { j.rej(DROPPED); });
    if (force) forceReload = { live: true, movie: true, series: true };
  }

  // Guide : une seule demande à la fois par chaîne, échec retenu 5 min, rien demandé pendant une pause fournisseur
  /** Garde au plus max entrées (les plus anciennes ajoutées partent d'abord) : la mémoire de la télé est limitée. */
  function trim(m, max) {
    var ks = Object.keys(m);
    for (var i = 0; i < ks.length - max; i++) delete m[ks[i]];
  }
  var epgPending = {}, epgFailAt = {};
  /* Plafond commun à tous les écrans : 2 demandes de guide à la fois, 150 ms entre deux, file de 12 au plus
     (la plus récente passe d'abord ; les plus anciennes sont abandonnées, sans compter comme un échec). */
  var EPG_MAX = 2, epgRun = 0, epgQ = [], DROPPED = { dropped: true };
  function epgLimited(fn) {
    return new Promise(function (res, rej) {
      epgQ.push({ fn: fn, res: res, rej: rej });
      if (epgQ.length > 12) epgQ.shift().rej(DROPPED);
      epgNext();
    });
  }
  function epgNext() {
    while (epgRun < EPG_MAX && epgQ.length) epgRunJob(epgQ.pop());
  }
  function epgRunJob(j) {
    epgRun++;
    function end() { epgRun--; setTimeout(epgNext, 150); }
    var r;
    try { r = j.fn(); } catch (e) { r = Promise.reject(e); }
    r.then(function (v) { end(); j.res(v); }, function (e) { end(); j.rej(e); });
  }
  function epg(ch) {
    var e = state.epg[ch.id];
    if (e && Date.now() - e.at < 30 * 60000) return Promise.resolve(e.list);
    if (epgPending[ch.id]) return epgPending[ch.id];
    if (Date.now() - (epgFailAt[ch.id] || 0) < 5 * 60000 || Net.paused()) return Promise.resolve(e ? e.list : []);
    var prov = state.provider;
    var p = epgLimited(function () { return prov.shortEpg(ch); }).then(function (list) {
      delete epgPending[ch.id]; delete epgFailAt[ch.id];
      state.epg[ch.id] = { at: Date.now(), list: list }; trim(state.epg, 400); return list;
    }, function (err) { delete epgPending[ch.id]; if (err !== DROPPED) epgFailAt[ch.id] = Date.now(); return e ? e.list : []; });
    epgPending[ch.id] = p;
    return p;
  }

  function details(item) {
    var k = item.kind + ':' + item.id;
    if (state.details[k]) return Promise.resolve(state.details[k]);
    return state.provider.details(item).then(function (d) { state.details[k] = d; trim(state.details, 60); return d; });
  }

  /* ------------------------------------------------------------------ Favoris */
  function favKey(item) { return item.kind + ':' + item.id; }
  // Index des favoris (recherche directe au lieu de parcourir la liste pour chacun des 150 000 films)
  var favIdx = {}, favRef = null, favLen = -1;
  function favMap() {
    var f = state.favorites;
    if (f !== favRef || f.length !== favLen) {
      favIdx = {};
      for (var i = 0; i < f.length; i++) favIdx[f[i]] = true;
      favRef = f; favLen = f.length;
    }
    return favIdx;
  }
  function isFav(item) { return favMap()[item.kind + ':' + item.id] === true; }
  function toggleFav(item) {
    var k = favKey(item), i = state.favorites.indexOf(k);
    if (i >= 0) state.favorites.splice(i, 1); else state.favorites.push(k);
    favLen = -1;
    saveFavorites();
    UI.toast(i >= 0 ? T('app_fav_removed', { name: item.name }) : T('app_fav_added', { name: item.name }), 2000);
    return i < 0;
  }

  /* ------------------------------------------------------------------ Historique (propre à chaque playlist)
     Chaînes récemment regardées + « Poursuivre la lecture » des films et séries. */
  function histKey(name) {
    var k = favStoreKey(state.source);
    return k ? name + '_' + k.slice(10) : null;
  }
  var histMemo = { k: null, v: null };
  var History = {
    /** Identifiants des chaînes récentes, la plus récente d'abord. */
    recentLive: function () { var k = histKey('recent_live'); return (k && U.store.get(k, [])) || []; },
    addLive: function (item) {
      var k = histKey('recent_live'); if (!k || !item || !item.id) return;
      var ids = History.recentLive().filter(function (x) { return x !== item.id; });
      ids.unshift(item.id);
      U.store.set(k, ids.slice(0, 30));
    },
    /** clé « movie:id » / « series:id » → { ep, pos, dur, at } */
    // Gardé en mémoire : la grille des films le consulte pour chaque affiche à chaque flèche
    all: function () {
      var k = histKey('progress'); if (!k) return {};
      if (histMemo.k !== k) histMemo = { k: k, v: U.store.get(k, {}) || {} };
      return histMemo.v;
    },
    get: function (key) { return History.all()[key] || null; },
    /** Position notée ; vu presque en entier : retiré (série : passe à l'épisode suivant, au début). */
    save: function (key, epId, pos, dur, nextEpId) {
      var k = histKey('progress'); if (!k || !key || !(dur > 0)) return;
      var m = History.all(), now = Date.now();
      var done = pos >= dur * 0.95 || dur - pos < 90000;
      if (done && nextEpId) m[key] = { ep: nextEpId, pos: 0, dur: 0, at: now };
      else if (done) delete m[key];
      else if (pos < 20000) { if (m[key] && m[key].ep === (epId || null)) return; m[key] = { ep: epId || null, pos: 0, dur: dur, at: now }; }
      else m[key] = { ep: epId || null, pos: pos, dur: dur, at: now };
      // On garde les 40 plus récents
      var keys = Object.keys(m).sort(function (a, b) { return m[b].at - m[a].at; });
      keys.slice(40).forEach(function (x) { delete m[x]; });
      U.store.set(k, m);
      histMemo = { k: k, v: m };
    },
    /** Position de reprise (ms) d'un film ou d'un épisode précis. */
    resumeAt: function (key, epId) {
      var p = History.get(key);
      return p && (p.ep || null) === (epId || null) ? p.pos || 0 : 0;
    }
  };

  /* ------------------------------------------------------------------ Abonnement */
  /* Plusieurs playlists : liste enregistrée sur la télé, la playlist active reste dans « source » */
  var MAX_PLAYLISTS = 5;
  state.playlists = U.store.get('playlists', null) || (state.source ? [state.source] : []);

  function samePl(a, b) {
    if (!a || !b || a.type !== b.type) return false;
    if (a.type === 'xtream') return a.server === b.server && a.user === b.user && a.pass === b.pass;
    return a.url === b.url;
  }
  function savePlaylists() { U.store.set('playlists', state.playlists); }

  function rememberPlaylist(src) {
    for (var i = 0; i < state.playlists.length; i++) {
      if (samePl(state.playlists[i], src)) { state.playlists[i] = src; savePlaylists(); return; }
    }
    if (state.playlists.length >= MAX_PLAYLISTS) {
      // Liste pleine : la plus ancienne (hors celle en cours) laisse sa place
      var drop = 0;
      for (var j = 0; j < state.playlists.length; j++) if (!samePl(state.playlists[j], state.source)) { drop = j; break; }
      state.playlists.splice(drop, 1);
    }
    state.playlists.push(src);
    savePlaylists();
  }

  /** Met à jour la playlist active (ex. nouveau nom) dans la liste enregistrée. */
  function updateCurrent(src) {
    state.source = src;
    U.store.set('source', src);
    for (var i = 0; i < state.playlists.length; i++) if (samePl(state.playlists[i], src)) state.playlists[i] = src;
    savePlaylists();
  }

  /** shouldApply() faux = bascule annulée entre-temps : on ne change rien. */
  function connect(source, shouldApply) {
    var p = Api.provider(source);
    return p.check().then(function () {
      if (shouldApply && !shouldApply()) return;
      rememberPlaylist(source);
      state.source = source; state.provider = p;
      U.store.set('source', source);
      state.favorites = loadFavorites();   // les favoris suivent la playlist
      reloadAll();
      state.expiry = null;
      p.expiry().then(function (e) { state.expiry = e; }, function () {});
      Panel.hello(state.source, function () {});
      home();
    });
  }

  /** Retire une playlist ; si c'était celle en cours, on passe à la suivante (ou à l'écran de connexion). */
  /** Renomme une playlist enregistrée (vide = afficher son adresse) ; met à jour la playlist en cours si c'est elle. */
  function renamePlaylist(pl, name) {
    var v = String(name || '').trim().slice(0, 40);
    function apply(x) { if (v) x.name = v; else delete x.name; }
    for (var i = 0; i < state.playlists.length; i++) if (samePl(state.playlists[i], pl)) apply(state.playlists[i]);
    if (state.source && samePl(state.source, pl)) { apply(state.source); U.store.set('source', state.source); }
    savePlaylists();
  }

  function removePlaylist(src) {
    state.playlists = state.playlists.filter(function (x) { return !samePl(x, src); });
    savePlaylists();
    if (!samePl(src, state.source)) return Promise.resolve();
    var next = state.playlists[0];
    if (!next) { clearCurrent(); return Promise.resolve(); }
    switchPlaylist(next);
    return Promise.resolve();
  }

  /**
   * Bascule d'une playlist à l'autre, sans redémarrer : fenêtre « Connexion à … », puis, en cas d'échec,
   * la raison en clair et « Vous restez sur … » (Réessayer / OK). Retour annule.
   */
  var switching = null;
  function switchPlaylist(pl) {
    if (switching || samePl(pl, state.source)) return;
    var name = Api.label(pl), prevName = state.source ? Api.label(state.source) : null;
    var ov = U.$('#overlay');
    var prevScope = Nav.scope, prevFocus = Nav.current;
    var bg = U.el('div.dialog-bg'), box = U.el('div.dialog', { style: { textAlign: 'center', maxWidth: '1000px' } });
    bg.appendChild(box); ov.appendChild(bg);
    var token = {}; switching = token;
    function line(text, css) { return U.el('div', { text: text, style: css }); }
    function close(restore) {
      if (switching === token) switching = null;
      if (bg.parentNode) bg.remove();
      popKeys();
      if (restore) Nav.setScope(prevScope, prevFocus);
    }
    function loading() {
      box.innerHTML = '';
      box.appendChild(line(T('sw_title'), { fontSize: '24px', color: 'var(--muted)', marginBottom: '10px' }));
      box.appendChild(window.LPLoader ? LPLoader(T('sw_connecting', { n: name }), 'live') : line(T('sw_connecting', { n: name }), { fontSize: '32px' }));
      box.appendChild(line(T('sw_help'), { fontSize: '22px', color: 'var(--muted)', margin: '16px 0 28px', lineHeight: '1.4' }));
      var cancel = UI.button(T('cancel'), '✕', { onSelect: function () { close(true); } });
      box.appendChild(U.el('div', { style: { display: 'flex', justifyContent: 'center' } }, [cancel]));
      Nav.setScope(bg, cancel);
    }
    function failed(msg) {
      box.innerHTML = '';
      box.appendChild(line('⚠', { fontSize: '56px', color: 'var(--danger)' }));
      box.appendChild(line(T('sw_failed', { n: name }), { fontSize: '36px', fontWeight: '800', color: 'var(--accent)', margin: '6px 0 14px' }));
      box.appendChild(line(msg, { fontSize: '28px', lineHeight: '1.45' }));
      if (prevName) box.appendChild(line(T('sw_stay', { n: prevName }), { fontSize: '24px', color: 'var(--muted)', marginTop: '14px' }));
      var retry = UI.button(T('sw_retry'), '↻', { primary: true, onSelect: attempt });
      var ok = UI.button(T('ok'), '✓', { onSelect: function () { close(true); } });
      ok.style.marginLeft = '24px';   // pas de « gap » flex sur les télés 2018
      box.appendChild(U.el('div', { style: { display: 'flex', justifyContent: 'center', marginTop: '30px' } }, [retry, ok]));
      Nav.setScope(bg, retry);
    }
    function attempt() {
      loading();
      connect(pl, function () { return switching === token; }).then(function () {
        if (switching !== token) return;
        close(false);                       // connect() a déjà affiché l'accueil de la nouvelle playlist
        UI.toast(T('sw_done', { n: name }), 3000);
      }, function (e) {
        if (switching !== token) return;
        failed(Net.friendly(e));
      });
    }
    pushKeys(function (k) { if (k === 'back') { close(true); return true; } return false; });
    attempt();
  }

  function clearCurrent() {
    var oldPrefix = cachePrefix(); if (oldPrefix) Cache.del(oldPrefix);   // listes gardées de cette playlist
    state.source = null; state.provider = null; reloadAll();
    state.favorites = [];
    U.store.del('source');
    stack = []; cur = null;
    show({ name: 'setup' });
  }

  function logout() { if (state.source) removePlaylist(state.source); else clearCurrent(); }

  /* ------------------------------------------------------------------ Panel d'activation */
  /** Ordres du panel : modifier (replace) ou supprimer (delete) une playlist enregistrée ; introuvable = ignoré. */
  function applyPlaylistCmds(cmds) {
    cmds.forEach(function (c) {
      var old = null;
      for (var i = 0; i < state.playlists.length; i++) if (samePl(state.playlists[i], c.match)) { old = state.playlists[i]; break; }
      if (!old) return;
      var wasCurrent = samePl(old, state.source);
      if (c.op === 'delete') { removePlaylist(old); return; }
      if (c.op !== 'replace' || !c['new']) return;
      var n = c['new'];
      var src = n.type === 'xtream' ? { type: 'xtream', server: n.server, user: n.user, pass: n.pass } : { type: 'm3u', url: n.url, epg: n.epg || null };
      if (n.name || old.name) src.name = n.name || old.name;
      state.playlists = state.playlists.filter(function (x) { return x === old || !samePl(x, src); })
        .map(function (x) { return x === old ? src : x; });
      savePlaylists();
      // Playlist en cours : on s'y reconnecte avec la nouvelle adresse (fenêtre de bascule habituelle)
      if (wasCurrent && samePl(src, state.source)) updateCurrent(src);
      else if (wasCurrent && !switching) switchPlaylist(src);
    });
  }

  function panelLoop() {
    // Le contrôle suivant est toujours programmé, même si celui-ci échoue ou plante (sinon plus aucun contrôle d'activation)
    var scheduled = false;
    function again() {
      if (scheduled) return; scheduled = true;
      // 15 s en attente d'activation ou de playlist ; sinon 4 à 6 min au hasard (charge du panel faible et étalée)
      setTimeout(panelLoop, (Panel.locked() || !state.source) ? 15000 : 240000 + Math.floor(Math.random() * 120000));
    }
    var p;
    try {
      p = Panel.hello(state.source, function (src) {
        // Playlist envoyée depuis le site : même fenêtre de bascule (ou connexion directe s'il n'y en a pas encore)
        if (state.source && !switching) switchPlaylist(src);
        else { UI.toast(T('app_playlist_received'), 4000); connect(src).catch(function (e) { UI.toast(Net.friendly(e), 5000); }); }
      }, applyPlaylistCmds);
    } catch (e) { again(); return; }
    Promise.resolve(p).then(function () {
      if (Panel.locked() && (!cur || cur.name !== 'activation')) { Player.stop(); stack = []; cur = null; show({ name: 'activation' }); }
      else if (!Panel.locked() && cur && cur.name === 'activation') { stack = []; cur = null; show({ name: welcomeWanted() ? 'welcome' : state.source ? 'home' : 'setup' }); }
      // Licence activée pendant la bienvenue : on passe directement à l'appli
      else if (cur && cur.name === 'welcome' && !Panel.inTrial()) welcomeDone();
      if (cur && cur.def.refresh) cur.def.refresh();
    }).catch(function (e) { try { console.warn('panel', e); } catch (x) {} }).then(again, again);
  }

  /* ------------------------------------------------------------------ Bienvenue (licence et essai) */
  // Affichée à chaque ouverture pendant l'essai ; « Commencer l'essai » la ferme jusqu'à la prochaine ouverture
  var welcomeClosed = false;
  function welcomeWanted() { return !welcomeClosed && Panel.inTrial(); }
  function welcomeDone() {
    welcomeClosed = true;
    stack = []; if (cur && cur.def.leave) try { cur.def.leave(); } catch (e) {} cur = null;
    show({ name: Panel.locked() ? 'activation' : state.source ? 'home' : 'setup' });
  }

  /* ------------------------------------------------------------------ Démarrage */
  function fitToWindow() {
    if (U.onTizen()) return;
    var s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    var st = U.$('#stage'); st.style.transform = 'scale(' + s + ')';
    document.documentElement.style.width = document.body.style.width = (1920 * s) + 'px';
    document.documentElement.style.height = document.body.style.height = (1080 * s) + 'px';
  }

  /* Scène de démarrage : logo animé ~3 s, l'écran d'accueil se prépare dessous */
  // 3,6 s comptées depuis l'ouverture de l'appli (et non depuis la fin du chargement de l'interface)
  var introOn = !!document.getElementById('intro'), introTimer = null, introPct = 0,
    introT0 = Date.now() - (window.performance && performance.now ? performance.now() : 0);
  function endIntro() {
    if (!introOn) return;
    introOn = false; clearTimeout(introTimer);
    var el = U.$('#intro'); if (!el) return;
    el.className = 'out';
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 650);
  }
  function scheduleIntroEnd() {
    if (!introOn) return;
    // fin après 3,6 s, mais pas avant que la barre de chargement ait atteint 100 % (6 s au plus)
    function tryEnd() {
      if (introPct < 100 && Date.now() - introT0 < 6000) { introTimer = setTimeout(tryEnd, 100); return; }
      introTimer = setTimeout(endIntro, introPct < 100 ? 0 : 250);
    }
    introTimer = setTimeout(tryEnd, Math.max(0, 3600 - (Date.now() - introT0)));
  }

  /** Empêche l'économiseur d'écran / la veille de la télé tant que l'appli est au premier plan. */
  function keepAwake() {
    try {
      webapis.appcommon.setScreenSaver(webapis.appcommon.AppCommonScreenSaverState.SCREEN_SAVER_OFF,
        function () {}, function () {});
    } catch (e) { /* pas sur une télé */ }
  }

  function start() {
    registerTvKeys();
    keepAwake();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) keepAwake(); });
    setInterval(keepAwake, 10 * 60 * 1000);
    fitToWindow(); window.addEventListener('resize', fitToWindow);
    I18N.init(function () {
      document.documentElement.lang = I18N.lang;
      var tag = U.$('#intro-tag'); if (tag) tag.textContent = T('app_intro_tag');
    // Pourcentage de la barre de chargement, au rythme du remplissage (CSS : 2,6 s à partir de 0,7 s)
    var bar = U.$('#intro .intro-bar');
    if (bar) {
      var pc = bar.querySelector('.intro-pct');
      if (!pc) { pc = document.createElement('div'); pc.className = 'intro-pct'; bar.appendChild(pc); }
      // lu sur le remplissage lui-même (clip-path animé « inset(0 X% 0 0) ») pour que le chiffre suive exactement la barre
      var fill = bar.firstElementChild;
      (function tick() {
        var cp = '', m = null;
        try { var cs = getComputedStyle(fill); cp = cs.clipPath || cs.webkitClipPath || ''; } catch (e) {}
        m = /inset\(\s*[\d.]+px\s+([\d.]+)%/.exec(cp);
        var pct = m ? 100 - parseFloat(m[1]) : (/inset\(\s*0(px)?\s+0(px)?/.test(cp) ? 100 : 0);
        introPct = pct; pc.textContent = Math.round(pct) + '%';
        if (introOn && pct < 100) (window.requestAnimationFrame || function (f) { setTimeout(f, 40); })(tick);
      })();
    } else introPct = 100;
      scheduleIntroEnd();
      // Relance après un changement de thème bleu : pas d'écran de bienvenue, retour direct dans Réglages › Thème
      var backToTheme = false; try { backToTheme = sessionStorage.getItem('lpOpenSettings') === '1'; sessionStorage.removeItem('lpOpenSettings'); } catch (e) {}
      if (backToTheme) welcomeClosed = true;
      show({ name: Panel.locked() ? 'activation' : welcomeWanted() ? 'welcome' : (state.source ? 'home' : 'setup') });
      if (backToTheme && cur && cur.name === 'home') go('settings', { section: 'theme' });
      panelLoop();
      if (state.provider) state.provider.expiry().then(function (e) { state.expiry = e; if (cur && cur.def.refresh) cur.def.refresh(); }, function () {});
    });
  }

  I18N.add({
    fr: {
      app_exit_q: 'Quitter Life Player ?', app_exit: 'Quitter', app_exit_sub: 'Vos chaînes, films et séries vous attendent.',
      app_fav_added: '★ {name} ajouté aux favoris', app_fav_removed: '{name} retiré des favoris',
      app_playlist_received: 'Nouvelle playlist reçue depuis le site : chargement…',
      app_screen_error: 'Cet écran n\'a pas pu s\'afficher. Retour à l\'accueil.',
      app_intro_tag: 'Votre lecteur multimédia, tout simplement intelligent'
    },
    en: {
      app_exit_q: 'Exit Life Player?', app_exit: 'Exit', app_exit_sub: 'Your channels, movies and series will be waiting for you.',
      app_fav_added: '★ {name} added to favorites', app_fav_removed: '{name} removed from favorites',
      app_playlist_received: 'New playlist received from the website: loading…',
      app_screen_error: 'This screen could not be shown. Back to home.',
      app_intro_tag: 'Your multimedia player, simply clever'
    }
  });

  return { register: register, go: go, back: back, home: home, exit: exitApp, welcomeDone: welcomeDone, askExit: askExit, start: start, state: state, catalog: catalog, epg: epg,
    details: details, isFav: isFav, toggleFav: toggleFav, favKey: favKey, history: History, connect: connect, logout: logout, reloadAll: reloadAll,
    removePlaylist: removePlaylist, renamePlaylist: renamePlaylist, samePlaylist: samePl, switchPlaylist: switchPlaylist, saveFavorites: saveFavorites, updateCurrent: updateCurrent, MAX_PLAYLISTS: MAX_PLAYLISTS,
    pushKeys: pushKeys, popKeys: popKeys, theme: theme, setTheme: setTheme, diamond: diamond, setDiamond: setDiamond, zellige3d: zellige3d, setZellige3d: setZellige3d, get current() { return cur; } };
})();

;
/* Life Player · écran « Ajouter votre playlist » : formulaire à gauche, état de la télé + QR code à droite. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      su_title: 'Ajouter votre playlist', su_title_add: 'Ajouter une autre playlist', su_cancel: 'Annuler',
      su_help: 'Entrez les codes ou le lien fournis par votre fournisseur IPTV, ou envoyez-les depuis votre téléphone avec le QR code.',
      su_xtream: 'Code Xtream', su_m3u: 'Lien M3U',
      su_server: 'Serveur (ex. http://exemple.com:8080)', su_user: 'Identifiant', su_pass: 'Mot de passe',
      su_url: 'Lien de la liste M3U', su_epg: 'Lien du guide TV (XMLTV, facultatif)', su_name: 'Nom de la playlist (facultatif, ex. : Salon)',
      su_connect: 'Se connecter', su_connecting: 'Connexion…', su_missing: 'Remplissez tous les champs.',
      st_title: 'État de cette télé', st_mac: 'Adresse MAC', st_code: 'Code appareil', st_access: 'Accès Life Player',
      st_playlist: 'Playlist', st_none: 'aucune', st_scan: 'Scannez avec le téléphone',
      st_scan_help: 'pour voir cet état et envoyer votre playlist',
      st_checked: 'Vérifié', st_checking: 'en cours…', st_offline: 'hors connexion'
    },
    en: {
      su_title: 'Add your playlist', su_title_add: 'Add another playlist', su_cancel: 'Cancel',
      su_help: 'Enter the codes or link from your IPTV provider, or send them from your phone with the QR code.',
      su_xtream: 'Xtream code', su_m3u: 'M3U link',
      su_server: 'Server (e.g. http://example.com:8080)', su_user: 'Username', su_pass: 'Password',
      su_url: 'M3U playlist link', su_epg: 'TV guide link (XMLTV, optional)', su_name: 'Playlist name (optional, e.g. Living room)',
      su_connect: 'Connect', su_connecting: 'Connecting…', su_missing: 'Please fill in all fields.',
      st_title: 'This TV\'s status', st_mac: 'MAC address', st_code: 'Device code', st_access: 'Life Player access',
      st_playlist: 'Playlist', st_none: 'none', st_scan: 'Scan with your phone',
      st_scan_help: 'to see this status and send your playlist',
      st_checked: 'Checked', st_checking: 'in progress…', st_offline: 'offline'
    }
  });

  /** Carte « État de cette télé » (réutilisée par l'écran d'activation) */
  window.StateCard = function (showIds) {
    // Comme DeviceStateCard d'Android : libellé 240 px à gauche, valeur à droite
    function row(label, valueEl) {
      return el('div', { style: { display: 'flex', alignItems: 'center', padding: '17px 0' } }, [
        el('span.muted', { text: label, style: { fontSize: '26px', width: '240px', flex: '0 0 240px' } }),
        el('div', { style: { flex: '1', display: 'flex', justifyContent: 'flex-end', minWidth: '0' } }, [valueEl])
      ]);
    }
    function val(text, style) {
      var o = { fontSize: '26px', fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' };
      for (var k in style || {}) o[k] = style[k];
      return el('span', { text: text, style: o });
    }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    var s = App.state.source;
    var st = Panel.effective(Panel.state.access);
    var rgb = st === 'active' ? '94,227,155' : st === 'trial' ? '226,184,90' : st ? '255,107,107' : '160,150,176';
    var access = el('span', { text: Panel.label(), style: { color: 'rgb(' + rgb + ')', background: 'rgba(' + rgb + ',.15)', borderRadius: '999px', padding: '6px 20px', fontWeight: '700', fontSize: '24px', whiteSpace: 'nowrap' } });
    var at = Panel.state.checkedAt, d = new Date(at);
    var checked = Panel.state.checking ? T('st_checking') : !at ? T('st_offline') : pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
    return el('div.panel', { style: { width: showIds ? '680px' : '660px', padding: '40px', borderRadius: '32px', flex: '0 0 auto' } }, [
      el('div', { text: T('st_title'), style: { fontSize: '34px', fontWeight: '700', marginBottom: '10px' } }),
      showIds ? row(T('st_mac'), val(Panel.mac, { fontSize: '28px', fontWeight: '700', fontFamily: 'monospace' })) : null,
      showIds ? row(T('st_code'), val(Panel.code, { fontSize: '32px', fontWeight: '700', fontFamily: 'monospace', color: 'var(--accent)' })) : null,
      row(T('st_access'), access),
      row(T('st_playlist'), val(s ? (s.type === 'xtream' ? 'Xtream · ' : 'M3U · ') + Api.label(s) : T('st_none'), s ? null : { color: 'var(--muted)' })),
      row(T('st_checked'), val(checked, { fontWeight: '400', color: !at && !Panel.state.checking ? 'var(--danger)' : '#fff' })),
      el('div', { style: { height: '2px', background: '#2f1f48', margin: '20px 0' } }),
      el('div', { style: { display: 'flex', gap: '28px', alignItems: 'center' } }, [
        UI.qr(Panel.siteUrl(), 236),
        el('div', null, [
          el('div', { text: T('st_scan'), style: { fontSize: '30px', fontWeight: '700', lineHeight: '46px' } }),
          el('div.muted', { text: T('st_scan_help'), style: { fontSize: '26px', margin: '10px 0', lineHeight: '34px' } }),
          el('div.accent', { text: Panel.siteLabel, style: { fontSize: '24px', lineHeight: '30px' } })
        ])
      ])
    ]);
  };

  App.register('setup', {
    render: function (params) {
      var mode = 'xtream';
      // Ajout d'une playlist supplémentaire (depuis Réglages) : Annuler / Retour reviennent aux Réglages
      var adding = !!(params && params.adding && App.state.source);
      // Champs comme les OutlinedTextField d'Android : fond transparent, contour fin, or au focus
      if (!document.getElementById('su-css')) {
        var css = document.createElement('style'); css.id = 'su-css';
        css.textContent = '.su-screen .field { height:112px; padding:0 30px; border-radius:8px; border:2px solid #938f99; background:transparent; font-size:32px; color:#fff; }' +
          '.su-screen .field::placeholder { color:#cac4d0; }' +
          '.su-screen .field.focused { border:4px solid var(--accent); padding:0 28px; }' +
          'body.lp-diamond .su-screen .field { background:transparent; border-color:#938f99; }' +
          'body.lp-diamond .su-screen .field.focused { border-color:#e2b85a; }' +
          // Onglets = TvButton d'Android : sans contour, violet si choisi, texte gris sinon, or au focus
          '.su-screen .tab, body.lp-diamond .su-screen .tab { background:transparent !important; border:0 !important; border-radius:20px; padding:20px 32px; font-size:32px; font-weight:400; color:#a096b0 !important; box-shadow:none !important; }' +
          '.su-screen .tab.selected, body.lp-diamond .su-screen .tab.selected { background:#4a1f73 !important; color:#fff !important; font-weight:600; }' +
          '.su-screen .tab.focused, body.lp-diamond .su-screen .tab.focused { background:#e2b85a !important; color:#1a0b2e !important; border:0 !important; }' +
          'body.lp-diamond .su-screen .tab:after { display:none !important; }';
        document.head.appendChild(css);
      }
      var root = el('div.su-screen', { style: { position: 'absolute', inset: '0', background: 'linear-gradient(180deg,#1c0730,#0b0612 60%,#000)' } });
      var form = el('div', { style: { width: '1040px', flex: '0 0 auto' } });
      var msg = el('div', { style: { fontSize: '30px', minHeight: '40px', marginTop: '20px' } });

      function field(ph, type) {
        var i = el('input.field.focusable', { type: type || 'text', placeholder: ph, autocomplete: 'off' });
        i.addEventListener('select', function () { i.focus(); });
        return i;
      }
      var fServer = field(T('su_server'), 'url'), fUser = field(T('su_user')), fPass = field(T('su_pass'), 'password');
      var fUrl = field(T('su_url'), 'url'), fEpg = field(T('su_epg'), 'url');
      var fName = field(T('su_name'));                // nom affiché à la place de l'adresse (facultatif)

      var tabs = el('div', { style: { display: 'flex', gap: '16px', marginTop: '20px' } });
      var fields = el('div');
      function drawFields() {
        tabs.innerHTML = '';
        tabs.appendChild(UI.tab('', T('su_xtream'), null, mode === 'xtream', function () { mode = 'xtream'; drawFields(); }));
        tabs.appendChild(UI.tab('', T('su_m3u'), null, mode === 'm3u', function () { mode = 'm3u'; drawFields(); }));
        fields.innerHTML = '';
        if (mode === 'xtream') {
          fields.appendChild(el('div', { style: { marginTop: '38px' } }, [fServer]));
          fields.appendChild(el('div', { style: { display: 'flex', gap: '20px', marginTop: '38px' } }, [
            el('div', { style: { flex: '1' } }, [fUser]), el('div', { style: { flex: '1' } }, [fPass])]));
        } else {
          fields.appendChild(el('div', { style: { marginTop: '38px' } }, [fUrl]));
          fields.appendChild(el('div', { style: { marginTop: '38px' } }, [fEpg]));
        }
        fields.appendChild(el('div', { style: { marginTop: '38px' } }, [fName]));
        Nav.setScope(root, U.$all('.tab', tabs)[mode === 'xtream' ? 0 : 1]);
      }

      var busy = false;
      var connectBtn = UI.button(T('su_connect'), '▶', { primary: true, onSelect: function () {
        if (busy) return;
        var src;
        if (mode === 'xtream') {
          if (!fServer.value.trim() || !fUser.value.trim() || !fPass.value.trim()) { msg.className = 'danger'; msg.textContent = T('su_missing'); return; }
          src = { type: 'xtream', server: fServer.value.trim(), user: fUser.value.trim(), pass: fPass.value.trim() };
        } else {
          if (!/^https?:\/\//i.test(fUrl.value.trim())) { msg.className = 'danger'; msg.textContent = T('su_missing'); return; }
          src = { type: 'm3u', url: fUrl.value.trim(), epg: fEpg.value.trim() || null };
        }
        if (fName.value.trim()) src.name = fName.value.trim().slice(0, 40);
        busy = true; msg.className = 'accent'; msg.textContent = T('su_connecting');
        App.connect(src).catch(function (e) { busy = false; msg.className = 'danger'; msg.textContent = Net.friendly(e); });
      } });

      form.appendChild(el('div', { style: { display: 'flex', alignItems: 'center', gap: '12px' } }, [
        el('img', { src: 'img/logo_mark.png', alt: 'Lifeplayer TV', style: { height: '84px' } })]));
      form.appendChild(el('div.lux-title', { text: T(adding ? 'su_title_add' : 'su_title'), style: { fontSize: '52px', fontWeight: '700', marginTop: '20px', lineHeight: '1.2', display: 'inline-block' } }));
      form.appendChild(el('div.muted', { text: T('su_help'), style: { fontSize: '28px', lineHeight: '40px', marginTop: '20px' } }));
      form.appendChild(tabs);
      form.appendChild(fields);
      var btnRow = el('div', { style: { marginTop: '20px', display: 'flex', gap: '24px' } }, [connectBtn]);
      if (adding) btnRow.appendChild(UI.button(T('su_cancel'), '✕', { onSelect: function () { App.back(); } }));
      form.appendChild(btnRow);
      form.appendChild(msg);

      // Comme Android : formulaire de 1040 px + carte d'état de 680 px, centrés ensemble
      root.appendChild(el('div', { style: { position: 'absolute', left: '0', right: '0', top: '0', bottom: '80px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '80px' } }, [
        form, StateCard(true)]));
      root.appendChild(el('div.notice', { text: T('notice'), style: { position: 'absolute', left: '60px', right: '60px', bottom: '28px' } }));

      setTimeout(drawFields, 0);
      this._root = root;
      return root;
    },
    refresh: function () {
      // la carte d'état suit le panel (accès, essai…)
      var card = this._root && this._root.querySelector('.panel');
      if (card) { var n = StateCard(true); card.parentNode.replaceChild(n, card); }
    }
  });
})();

;
/* Life Player · accueil : logo, icônes et heure en haut ; grande tuile TV en direct à gauche,
   Films / Séries / Replay / Radio en grille 2 × 2 à droite ; infos du compte dans un bandeau en bas.
   Icônes premium dessinées sur mesure (trait doré dans un médaillon violet), comme sur Android. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      ho_legal: 'Life Player est un lecteur multimédia : il ne fournit aucun contenu et n\'est pas responsable des playlists ou des contenus ajoutés par l\'utilisateur.',
      ho_home: 'Accueil', ho_live: 'TV en direct', ho_live_sub: 'Toutes vos chaînes et le guide TV', ho_movies: 'Films', ho_series: 'Séries',
      ho_favorites: 'Favoris', ho_search: 'Recherche', ho_settings: 'Réglages', ho_reload: 'Recharger', ho_exit: 'Quitter',
      ho_reloaded: 'Listes rechargées', ho_guide: 'Guide TV', ho_replay: 'Replay', ho_radio: 'Radio',
      ho_bar_mac: 'MAC', ho_bar_code: 'Code', ho_bar_playlist: 'Playlist', ho_bar_access: 'Accès', ho_bar_expiry: 'Expire le',
      ho_days: 'dim.|lun.|mar.|mer.|jeu.|ven.|sam.', ho_months: 'janv.|févr.|mars|avr.|mai|juin|juil.|août|sept.|oct.|nov.|déc.'
    },
    en: {
      ho_legal: 'Life Player is a media player: it does not provide any content and is not responsible for the playlists or content added by the user.',
      ho_home: 'Home', ho_live: 'Live TV', ho_live_sub: 'All your channels and the TV guide', ho_movies: 'Movies', ho_series: 'Series',
      ho_favorites: 'Favorites', ho_search: 'Search', ho_settings: 'Settings', ho_reload: 'Reload', ho_exit: 'Exit',
      ho_reloaded: 'Lists reloaded', ho_guide: 'TV guide', ho_replay: 'Replay', ho_radio: 'Radio',
      ho_bar_mac: 'MAC', ho_bar_code: 'Code', ho_bar_playlist: 'Playlist', ho_bar_access: 'Access', ho_bar_expiry: 'Expires',
      ho_days: 'Sun|Mon|Tue|Wed|Thu|Fri|Sat', ho_months: 'Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec'
    }
  });

  /* ------------------------------------------------------------------ Icônes premium (grille 24 × 24) */
  function arcPath(cx, cy, r, start, sweep) {
    function pt(a) { a = a * Math.PI / 180; return (cx + r * Math.cos(a)).toFixed(2) + ' ' + (cy + r * Math.sin(a)).toFixed(2); }
    return 'M' + pt(start) + ' A' + r + ' ' + r + ' 0 ' + (sweep > 180 ? 1 : 0) + ' 1 ' + pt(start + sweep);
  }
  function starPath() {
    var d = '';
    for (var i = 0; i < 10; i++) {
      var a = (-90 + i * 36) * Math.PI / 180, r = i % 2 ? 4.2 : 9.5;
      d += (i ? 'L' : 'M') + (12 + r * Math.cos(a)).toFixed(2) + ' ' + (12.6 + r * Math.sin(a)).toFixed(2);
    }
    return d + 'Z';
  }
  function gearSpokes() {
    var d = '';
    for (var i = 0; i < 8; i++) {
      var a = i * 45 * Math.PI / 180;
      d += 'M' + (12 + 6.6 * Math.cos(a)).toFixed(2) + ' ' + (12 + 6.6 * Math.sin(a)).toFixed(2) +
        'L' + (12 + 9.4 * Math.cos(a)).toFixed(2) + ' ' + (12 + 9.4 * Math.sin(a)).toFixed(2);
    }
    return d;
  }
  var ICONS = {
    home: '<path d="M3 11L12 3.5L21 11M5.5 9.5V20.5H18.5V9.5M10 20.5V14.5H14V20.5"/>',
    guide: '<rect x="3" y="5" width="18" height="15.5" rx="2.5"/><path d="M3 9.5H21M8 3V6.5M16 3V6.5M7 13.5H17M7 17H13"/>',
    star: '<path d="' + starPath() + '"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4L20.5 20.5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.6"/><path d="' + gearSpokes() + '"/>',
    refresh: '<path d="' + arcPath(12, 12, 7.5, -60, 300) + '"/><path d="M15.75 2.8L15.75 5.8L12.9 6.3"/>',
    exit: '<path d="M13 4H5V20H13M10 12H20.5M16.5 8L20.5 12L16.5 16"/>',
    live: '<rect x="2.5" y="6.5" width="19" height="13" rx="2.5"/><path d="M8 2.5L12 6.5L16 2.5M10 10.5L15 13L10 15.5Z"/>',
    movie: '<rect x="3" y="10" width="18" height="10.5" rx="2"/><path d="M3.2 10L2.6 6.6L19.6 3.6L20.2 7ZM7.3 5.8L9.6 8.9M12.3 4.9L14.6 8"/>',
    series: '<path d="M7 4H21V14"/><rect x="3" y="7.5" width="14.5" height="12" rx="2"/><path d="M8.5 10.8L12.8 13.5L8.5 16.2Z"/>',
    replay: '<path d="' + arcPath(12.5, 12.5, 8, 200, 290) + '"/><path d="M3.2 6.6L4.9 10L8.4 8.6M12.5 8.2V12.8L15.5 14.6"/>',
    radio: '<circle cx="12" cy="12" r="2.2" class="fill"/><path d="' + arcPath(12, 12, 5.5, -45, 90) + arcPath(12, 12, 5.5, 135, 90).replace('M', ' M') +
      arcPath(12, 12, 9.2, -45, 90).replace('M', ' M') + arcPath(12, 12, 9.2, 135, 90).replace('M', ' M') + '"/>'
  };
  /** Médaillon premium : disque violet cerclé d'or, icône au trait doré (doré plein quand l'élément a le focus). */
  function pico(name, px) {
    return el('span.pico', { style: { width: px + 'px', height: px + 'px' }, html:
      '<svg viewBox="0 0 100 100"><circle class="bg" cx="50" cy="50" r="49"/><circle class="ring" cx="50" cy="50" r="47"/>' +
      '<g class="ic" transform="translate(22 22) scale(2.3333)">' + ICONS[name] + '</g></svg>' });
  }

  if (!document.getElementById('css-home')) {
    document.head.appendChild(el('style', { id: 'css-home', html: [
      '.home { position:absolute; top:0; right:0; bottom:0; left:0; background:transparent; }',
      '.home .hbg { position:absolute; top:0; right:0; bottom:0; left:0; background:radial-gradient(1400px 700px at 30% 25%, #3a0c5e 0%, #14031f 45%, #000 80%); }',
      '.home .waves { position:absolute; top:0; right:0; bottom:0; left:0; }',
      '.home .waves svg { width:100%; height:100%; display:block; }',
      '.home .hbg img.zel { position:absolute; left:0; top:0; width:1920px; height:1080px; }',
      '.pico { display:inline-block; position:relative; }',
      '.pico svg { width:100%; height:100%; display:block; overflow:visible; }',
      '.pico .bg { fill:url(#lpBadge); }',
      '.pico .ring { fill:none; stroke:url(#lpGold); stroke-width:3; opacity:.8; }',
      '.pico .ic { fill:none; stroke:url(#lpGold); stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }',
      '.pico .ic .fill { fill:url(#lpGold); stroke:none; }',
      '.focused .pico .bg { fill:url(#lpGold); }',
      '.focused .pico .ring { opacity:0; }',
      '.focused .pico .ic { stroke:#1a0b2e; }',
      '.focused .pico .ic .fill { fill:#1a0b2e; }',
      '.home .icons { position:absolute; right:286px; top:40px; display:flex; background:rgba(20,8,31,.85); border:2px solid rgba(226,184,90,0.18); padding:10px; border-radius:70px; }',
      '.home .icons .round + .round { margin-left:16px; }',
      '.home .round { width:96px; height:96px; border-radius:50%; position:relative; }',
      '.home .round .pico { width:96px; height:96px; }',
      '.home .round.focused { transform:scale(1.1); }',
      '.home .round .lbl { display:none; }',
      '.home .round.focused .lbl { display:block; position:absolute; left:50%; top:112px; transform:translateX(-50%); white-space:nowrap; font-size:22px; color:#fff; background:rgba(0,0,0,.75); padding:4px 12px; border-radius:8px; z-index:3; }',
      '.home .clock { position:absolute; right:60px; top:46px; text-align:right; }',
      '.home .clock .h { color:var(--accent); font-size:68px; font-weight:800; line-height:1; }',
      '.home .clock .d { color:var(--muted); font-size:26px; margin-top:8px; }',
      '.home .tile { position:absolute; border-radius:32px; overflow:hidden; border:2px solid rgba(226,184,90,0.16); background:#1a1029 center/cover no-repeat; }',
      '.home .tile:after { content:""; position:absolute; top:0; right:0; bottom:0; left:0; background:linear-gradient(180deg, transparent 35%, #000); }',
      '.home .tile .body { position:absolute; left:32px; bottom:28px; z-index:1; }',
      '.home .tile .name { color:var(--accent); font-size:48px; font-weight:800; margin-top:10px; }',
      '.home .tile .sub { color:rgba(255,255,255,.85); font-size:30px; margin-top:12px; }',
      '.home .tile.big .body { left:48px; bottom:44px; }',
      '.home .tile.big .name { font-size:76px; }',
      '.home .tile.focused { border:6px solid var(--accent); transform:scale(1.05); }',
      '.home .tile.big.focused { transform:scale(1.025); }',
      '.home .tile.radio { background:linear-gradient(180deg, #3a1460, #14061f); }',
      '.home .tile.radio svg.waves2 { position:absolute; right:0; top:0; width:62%; height:84%; opacity:.75; }',
      '.home .tile.radio.focused svg.waves2 { opacity:1; }',
      '.home .tile.playing { background-image:none !important; background-color:transparent !important; }',
      '.home .lastch { position:absolute; left:28px; top:28px; display:flex; align-items:center; padding:16px 22px; border-radius:16px; background:rgba(26,22,32,.85); font-size:28px; font-weight:700; letter-spacing:1px; max-width:80%; white-space:nowrap; overflow:hidden; }',
      '.home .tile .lastch { font-size:26px; padding:14px 20px; left:22px; top:22px; }',
      '.home .tile.big .lastch { font-size:28px; padding:16px 22px; left:28px; top:28px; }',
      '.home .tile.cover { background-position:center 25%; }',
      '.home .lastch span:last-child { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }',
      '.home .lastch .dot { width:18px; height:18px; border-radius:50%; background:#e53935; margin-right:18px; flex:none; }',
      '.home .legal { position:absolute; left:60px; right:60px; bottom:44px; text-align:center; font-size:22px; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }',
      '.home .bar { position:absolute; left:60px; right:60px; bottom:96px; height:88px; display:flex; align-items:center; padding:0 40px; ' +
        'background:rgba(14,4,24,.70); border:2px solid rgba(226,184,90,0.25); border-radius:24px; font-size:30px; }',
      '.home .bar .k { color:var(--accent); margin-right:20px; white-space:nowrap; font-size:26px; font-weight:600; }',
      '.home .bar .v { font-weight:700; white-space:nowrap; color:#fff; }',
      '.home .bar .sep { width:2px; height:44px; background:rgba(226,184,90,0.19); margin:0 28px; flex:none; }',
      '.home .bar .grow { flex:1; min-width:0; display:flex; align-items:center; }',
      '.home .bar .grow .v { overflow:hidden; text-overflow:ellipsis; }'
    ].join('\n') }));
  }

  // Icônes premium réutilisées par les autres écrans (barre d'icônes du Direct…)
  window.LPIcon = { pico: pico };

  /** Barre d'icônes verticale commune (Direct, Films, Séries, Recherche, Radio…). active = rubrique en cours. */
  window.LPRail = function (active) {
    function rk(id, icon, label, fn) {
      var r = el('div.rk.focusable' + (id === active ? '.on' : ''), null, [pico(icon, 74), el('span.lbl', { text: label })]);
      r.addEventListener('select', function () { if (id !== active) fn(); });
      return r;
    }
    return el('div.lv-rail.lp-rail', null, [
      rk('home', 'home', T('ho_home'), function () { App.home(); }),
      // Direct ↔ Guide TV : on bascule sans empiler l'historique (comme les onglets d'Android)
      rk('live', 'live', T('ho_live'), function () { App.go('live', {}, active === 'guide'); }),
      rk('guide', 'guide', T('ho_guide'), function () { App.go('guide', {}, active === 'live'); }),
      rk('movie', 'movie', T('ho_movies'), function () { App.go('vod', { kind: 'movie' }); }),
      rk('series', 'series', T('ho_series'), function () { App.go('vod', { kind: 'series' }); }),
      rk('replay', 'replay', T('ho_replay'), function () { App.go('replay'); }),
      rk('radio', 'radio', T('ho_radio'), function () { App.go('radio'); }),
      rk('favorites', 'star', T('ho_favorites'), function () { App.go('favorites'); }),
      rk('search', 'search', T('ho_search'), function () { App.go('search'); }),
      rk('settings', 'settings', T('ho_settings'), function () { App.go('settings'); })
    ]);
  };

  /** Écran de chargement premium : médaillon doré, arc qui tourne, texte et barre dorée animée. */
  window.LPLoader = function (text, icon) {
    var t = String(text || ''), i = t.indexOf('…');
    var title = i >= 0 ? t.slice(0, i + 1) : t, detail = i >= 0 ? t.slice(i + 1).trim() : '';
    return el('div.lp-loader', null, [
      el('div.lp-ring', null, [el('div.lp-arc'), pico(icon || 'live', 120)]),
      el('div.lp-lt', { text: title }),
      detail ? el('div.lp-ld', { text: detail }) : null,
      el('div.lp-lbar', null, [el('div')])
    ]);
  };

  var clockTimer = null;

  /** Dernière chaîne regardée, liée à la playlist en cours (une autre playlist = rien). */
  function plKey(s) { return !s ? '' : s.type === 'xtream' ? [s.server, s.user].join('|') : String(s.url); }
  window.LPLastChannel = {
    save: function (e) {
      if (!e || !e.url) return;
      // Groupe et chaîne notés aussi : la tuile de l'accueil rouvre Direct sur cette chaîne, dans son groupe
      var sel = App.state.liveSel || {};
      U.store.set('last_channel', { src: plKey(App.state.source), title: e.title || '', logo: e.logo || null, url: e.url,
        id: e.item && e.item.id != null ? e.item.id : null, cat: sel.cat || null });
    },
    get: function () {
      var c = U.store.get('last_channel', null);
      return c && c.url && c.src === plKey(App.state.source) ? c : null;
    }
  };
  /** Dernier film / dernière série regardés (image + nom), liés à la playlist en cours. */
  window.LPLastVod = {
    save: function (kind, name, image) {
      if (!image) return;
      U.store.set('last_' + kind, { src: plKey(App.state.source), name: name || '', image: image });
    },
    get: function (kind) {
      var c = U.store.get('last_' + kind, null);
      return c && c.image && c.src === plKey(App.state.source) ? c : null;
    }
  };
  var homePreview = false, homeBg = null, homeStart = null;
  function stopHomePreview() {
    clearTimeout(homeStart);
    if (homeBg) UI.videoHole(homeBg, null);
    if (!homePreview) return;
    homePreview = false;
    try { Player.stop(); Player.setRect(null); } catch (e) {}
  }

  App.register('home', {
    render: function () {
      var s = App.state.source;
      var root = el('div.home');
      // Fond (dégradé + vagues) dans un calque à part, percé à l'endroit de la vidéo de la tuile « TV en direct »
      var bgLayer = homeBg = el('div.hbg', null, [el('div.waves', { html: (function () {
        var W = 1920, H = 1080, s = '<svg viewBox="0 0 1920 1080" preserveAspectRatio="none">';
        [[0.18, 0.10, 0], [0.30, 0.08, 0.05], [0.42, 0.12, -0.05], [0.50, 0.06, 0.10]].forEach(function (w, i) {
          var y = w[0], a = w[1], sh = w[2];
          var d = 'M0,' + H * y + ' C' + W * (0.25 + sh) + ',' + H * (y - a) + ' ' + W * (0.55 + sh) + ',' + H * (y + a) + ' ' + W + ',' + H * (y - a / 2);
          s += '<path d="' + d + '" fill="none" stroke="#9b3be6" stroke-opacity=".10" stroke-width="46"/>' +
               '<path d="' + d + '" fill="none" stroke="#9b3be6" stroke-opacity=".22" stroke-width="14"/>' +
               '<path d="' + d + '" fill="none" stroke="' + (i === 2 ? '#f8e7b0' : '#d9a6ff') + '" stroke-opacity="' + (i === 2 ? '.55' : '.32') + '" stroke-width="2.5"/>';
        });
        return s + '</svg>';
      })() })]);
      // Thème zellige : rosaces dans les coins (image prête, zone des tuiles laissée libre)
      if (U.royal) bgLayer.appendChild(el('img.zel', { src: App.zellige3d() ? 'img/zellige_home_3d.png' : 'img/zellige_home.png', alt: '' }));
      root.appendChild(bgLayer);
      root.appendChild(el('img', { src: 'img/logo_horizontal.png', alt: 'Lifeplayer TV', style: { position: 'absolute', left: '60px', top: '30px', height: '132px' } }));

      // Raccourcis ronds
      function round(icon, label, fn) {
        var r = el('div.round.focusable', null, [pico(icon, 96), el('span.lbl', { text: label })]);
        r.addEventListener('select', fn);
        return r;
      }
      root.appendChild(el('div.icons', null, [
        round('guide', T('ho_guide'), function () { App.go('guide'); }),
        round('star', T('ho_favorites'), function () { App.go('favorites'); }),
        round('search', T('ho_search'), function () { App.go('search'); }),
        round('settings', T('ho_settings'), function () { App.go('settings'); }),
        round('refresh', T('ho_reload'), function () { App.reloadAll(true); UI.toast(T('ho_reloaded')); }),
        round('exit', T('ho_exit'), function () { App.askExit(); })
      ]));

      // Heure et date
      var hEl = el('div.h'), dEl = el('div.d');
      root.appendChild(el('div.clock', null, [hEl, dEl]));
      function tick() {
        var n = new Date();
        hEl.textContent = (n.getHours() < 10 ? '0' : '') + n.getHours() + ':' + (n.getMinutes() < 10 ? '0' : '') + n.getMinutes();
        dEl.textContent = T('ho_days').split('|')[n.getDay()] + ' ' + n.getDate() + ' ' + T('ho_months').split('|')[n.getMonth()];
      }
      tick();
      clearInterval(clockTimer);
      clockTimer = setInterval(tick, 15000);

      // Tuiles
      function tile(name, img, icon, box, fn, extra) {
        img = U.themeImg(img);
        var t = el('div.tile.focusable', { style: { left: box[0] + 'px', top: box[1] + 'px', width: box[2] + 'px', height: box[3] + 'px',
          backgroundImage: img ? 'url(' + img + ')' : 'none' } }, [
          el('div.body', null, [pico(icon, extra && extra.big ? 116 : 80), el('div.name', { text: name }),
            extra && extra.sub ? el('div.sub', { text: extra.sub }) : null])
        ]);
        if (extra && extra.big) t.classList.add('big');
        t.addEventListener('select', fn);
        return t;
      }
      // Mêmes proportions que l'accueil Android : grande tuile 1,05 part, grille 2 × 2 à droite, espaces de 28 px
      var TOP = 194, H = 672, GAP = 28, BW = 908, RX = 60 + BW + GAP, W2 = (1920 - 60 - RX - GAP) / 2, H2 = (H - GAP) / 2;
      var first = tile(T('ho_live'), 'img/tile_live.jpg', 'live', [60, TOP, BW, H], function () {
        var lc = window.LPLastChannel.get();
        // L'aperçu en cours est la chaîne que Direct va ouvrir : on le laisse tourner, Direct le reprend
        if (homePreview && lc && lc.id != null) { clearTimeout(homeStart); homePreview = false; if (homeBg) UI.videoHole(homeBg, null); }
        else stopHomePreview();
        if (lc && lc.id != null) { App.state.liveSel = { cat: lc.cat || '__all', id: lc.id }; App.go('live', { preview: true }); }
        else App.go('live');
      }, { big: true, sub: T('ho_live_sub') });
      root.appendChild(first);
      // Dernière chaîne regardée en fond de la tuile ; s'il n'y en a pas (ou si elle ne démarre pas), l'image reste
      var last = window.LPLastChannel.get();
      if (last) {
        var chip = el('div.lastch.hidden', null, [el('span.dot'), el('span', { text: U.splitTitle(last.title).title })]);
        first.appendChild(chip);
        homePreview = true;
        // Lancé après 1,2 s sur l'accueil seulement : un simple passage par l'accueil n'ouvre pas de flux
        clearTimeout(homeStart);
        homeStart = setTimeout(function () {
        if (!homePreview) return;
        Player.setRect({ x: 60, y: TOP, w: BW, h: H });
        Player.play(last.url, {
          onState: function (st) {
            if (!homePreview) return;
            if (st === 'playing') {
              first.classList.add('playing'); chip.classList.remove('hidden');
              UI.videoHole(bgLayer, { x: 60, y: TOP, w: BW, h: H });
            }
          },
          onError: function () {
            if (!homePreview) return;
            first.classList.remove('playing'); chip.classList.add('hidden');
            stopHomePreview();
          }
        }, { live: true });
        }, 1200);
      }
      // Films / Séries : affiche du dernier film / de la dernière série regardés (sinon l'image habituelle)
      function vodTile(kind, label, img, icon, box) {
        var last = window.LPLastVod.get(kind);
        var t = tile(label, last ? null : img, icon, box, function () { stopHomePreview(); App.go('vod', { kind: kind }); });
        if (last) {
          t.classList.add('cover');
          // Image chargée à part : si elle ne s'affiche pas, on remet l'image habituelle
          var probe = new Image();
          probe.onload = function () { t.style.backgroundImage = 'url("' + last.image.replace(/"/g, '%22') + '")'; };
          probe.onerror = function () { t.classList.remove('cover'); t.style.backgroundImage = 'url(' + U.themeImg(img) + ')'; };
          probe.src = last.image;
          t.appendChild(el('div.lastch', null, [el('span', { text: U.splitTitle(last.name).title })]));
        }
        return t;
      }
      root.appendChild(vodTile('movie', T('ho_movies'), 'img/tile_movies.jpg', 'movie', [RX, TOP, W2, H2]));
      root.appendChild(vodTile('series', T('ho_series'), 'img/tile_series.jpg', 'series', [RX + W2 + GAP, TOP, W2, H2]));
      root.appendChild(tile(T('ho_replay'), 'img/tile_replay.jpg', 'replay', [RX, TOP + H2 + GAP, W2, H2], function () { App.go('replay'); }));
      root.appendChild(radioTile([RX + W2 + GAP, TOP + H2 + GAP, W2, H2]));

      // Tuile Radio dessinée (ondes jaunes autour d'un point), comme sur Android
      function radioTile(box) {
        var t = tile(T('ho_radio'), null, 'radio', box, function () { App.go('radio'); });
        t.classList.add('radio');
        // fond violet comme Android (le style « backgroundImage: none » de la tuile l'écrasait)
        t.style.backgroundImage = U.themeColors('linear-gradient(180deg, #3a1460, #14061f)');
        var arcs = '';
        [16, 27, 38].forEach(function (r, i) {
          var o = (1 - i * 0.25).toFixed(2);
          arcs += '<path d="' + arcPath(50, 50, r, -45, 90) + '" stroke-opacity="' + o + '"/><path d="' + arcPath(50, 50, r, 135, 90) + '" stroke-opacity="' + o + '"/>';
        });
        t.insertAdjacentHTML('afterbegin', U.themeColors('<svg class="waves2" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">' +
          '<g fill="none" stroke="#e2b85a" stroke-width="2.4" stroke-linecap="round">' + arcs + '</g>' +
          '<circle cx="50" cy="50" r="8" fill="url(#lpGold)"/></svg>'));
        return t;
      }

      // Bandeau du bas : MAC, code, playlist, accès, expiration
      var bar = el('div.bar');
      function drawBar() {
        bar.innerHTML = '';
        function pair(k, v, grow) {
          return el(grow ? 'div.grow' : 'div', grow ? {} : { style: { display: 'flex', alignItems: 'center' } }, [el('span.k', { text: k }), el('span.v', { text: v })]);
        }
        bar.appendChild(pair(T('ho_bar_mac'), Panel.mac));
        bar.appendChild(el('div.sep'));
        bar.appendChild(pair(T('ho_bar_code'), Panel.code));
        bar.appendChild(el('div.sep'));
        bar.appendChild(pair(T('ho_bar_playlist'), Api.label(s), true));
        bar.appendChild(el('div.sep'));
        bar.appendChild(pair(T('ho_bar_access'), Panel.label()));
        bar.appendChild(el('div.sep'));
        bar.appendChild(pair(T('ho_bar_expiry'), App.state.expiry || '…'));
      }
      drawBar();
      this._drawBar = drawBar;
      root.appendChild(bar);
      // Mention légale : simple lecteur, aucun contenu fourni
      root.appendChild(el('div.legal', { text: T('ho_legal') }));

      this._first = first;
      return root;
    },
    firstFocus: function () { return this._first; },
    refresh: function () { if (this._drawBar) this._drawBar(); },
    leave: function () { clearInterval(clockTimer); clockTimer = null; stopHomePreview(); }
  });
})();

;
/* Life Player · « Activation requise » : essai terminé, abonnement expiré ou télé bloquée. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      ac_required: 'Activation requise', ac_blocked: 'Accès bloqué', ac_code: 'Code refusé',
      ac_required_txt: 'La période d\'essai ou l\'abonnement Life Player est terminé. Donnez ces informations à votre revendeur pour activer cette télé.',
      ac_blocked_txt: 'Cette télé a été bloquée. Contactez votre revendeur avec les informations ci-dessous.',
      ac_code_txt: 'Cette télé a été réinitialisée. Demandez à votre revendeur de réinitialiser le code dans le panel.',
      ac_auto: 'Vérification automatique toutes les 15 secondes : l\'appli se débloque toute seule après l\'activation.',
      ac_check: 'Vérifier maintenant', ac_quit: 'Quitter', ac_checking: 'Vérification…'
    },
    en: {
      ac_required: 'Activation required', ac_blocked: 'Access blocked', ac_code: 'Code refused',
      ac_required_txt: 'The Life Player trial or subscription has ended. Give this information to your reseller to activate this TV.',
      ac_blocked_txt: 'This TV has been blocked. Contact your reseller with the information below.',
      ac_code_txt: 'This TV has been reset. Ask your reseller to reset the code in the panel.',
      ac_auto: 'Checked automatically every 15 seconds: the app unlocks by itself once activated.',
      ac_check: 'Check now', ac_quit: 'Exit', ac_checking: 'Checking…'
    }
  });

  function idBox(label, value) {
    return el('div', { style: { background: 'rgba(14,4,24,.7)', border: '2px solid rgba(226,184,90,.42)', borderRadius: '24px', padding: '22px 36px' } }, [
      el('div.accent', { text: label, style: { fontSize: '26px', fontWeight: '600' } }),
      el('div.mono', { text: value, style: { fontSize: '48px', fontWeight: '700', marginTop: '4px', color: '#fff' } })]);
  }

  App.register('activation', {
    render: function () {
      var st = Panel.effective(Panel.state.access);
      var title = st === 'blocked' ? 'ac_blocked' : st === 'code_mismatch' ? 'ac_code' : 'ac_required';
      var root = el('div', { style: { position: 'absolute', inset: '0', background: 'linear-gradient(180deg,#1c0730,#0b0612 60%,#000)' } });
      var check = UI.button(T('ac_check'), '⟳', { primary: true, onSelect: function () {
        Panel.hello(App.state.source, function () {}).then(function () { if (!Panel.locked()) App.home(); });
      } });
      // Comme Android : colonne de 1080 px + carte d'état de 660 px, centrées ensemble
      var left = el('div', { style: { width: '1080px' } }, [
        el('img', { src: 'img/home_logo.png', style: { height: '180px', display: 'block' } }),
        el('div.lux-title', { text: T(title), style: { fontSize: '68px', fontWeight: '800', marginTop: '28px', lineHeight: '1.2', display: 'inline-block' } }),
        el('div', { text: T(title + '_txt'), style: { fontSize: '34px', lineHeight: '50px', marginTop: '28px', color: 'rgba(255,255,255,.9)' } }),
        el('div', { style: { display: 'flex', gap: '28px', marginTop: '28px' } }, [idBox(T('st_mac'), Panel.mac), idBox(T('st_code'), Panel.code)]),
        el('div.muted', { text: T(Panel.state.checking ? 'ac_checking' : 'ac_auto'), style: { fontSize: '28px', marginTop: '28px', lineHeight: '1.4' } }),
        el('div', { style: { display: 'flex', gap: '24px', marginTop: '28px' } }, [check,
          UI.button(T('ac_quit'), '✕', { onSelect: function () { App.exit(); } })])
      ]);
      root.appendChild(el('div', { style: { position: 'absolute', left: '0', right: '0', top: '0', bottom: '80px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '80px' } }, [
        left, StateCard(false)]));
      root.appendChild(el('div.notice', { text: T('notice'), style: { position: 'absolute', left: '60px', right: '60px', bottom: '28px' } }));
      this._check = check;
      return root;
    },
    firstFocus: function () { return this._check; },
    key: function (k) {
      if (k === 'back') { try { tizen.application.getCurrentApplication().hide(); } catch (e) {} return true; }
      return false;
    }
  });
})();

/* Life Player · Bienvenue : à chaque ouverture pendant l'essai, licence par télé et démarche d'activation. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      wc_kicker: 'Bienvenue', wc_title: 'Activez Life Player<br>sur cette télé',
      wc_lead: 'Life Player fonctionne avec une <b>licence par télé</b>. Vous pouvez l\'utiliser gratuitement pendant {n} jours, le temps de l\'acheter.',
      wc_days: 'jours', wc_day: 'jour', wc_until: 'Essai gratuit jusqu\'au {date}', wc_ndays: 'Essai gratuit de {n} jours',
      wc_after: 'Après cette date, l\'appli reste bloquée tant que la licence n\'est pas activée.',
      wc_s1: 'Notez le code de cette télé', wc_s1b: 'Adresse MAC et code appareil, à droite de l\'écran',
      wc_s2: 'Achetez la licence sur {site} ou chez votre revendeur', wc_s2b: 'Scannez le QR code, ou donnez ces deux codes à votre revendeur',
      wc_s3: 'Votre télé se débloque toute seule', wc_s3b: 'Pas besoin de redémarrer : l\'activation est vérifiée automatiquement',
      wc_start: 'Commencer l\'essai gratuit', wc_have: 'J\'ai déjà une licence', wc_checking: 'Vérification…',
      wc_not_active: 'Cette télé n\'est pas encore activée. Après l\'achat, l\'activation peut prendre quelques minutes.',
      wc_card_k: 'Activer cette télé', wc_card_t: 'Scannez avec votre téléphone',
      wc_card_h: 'La page d\'activation s\'ouvre avec le code de cette télé déjà rempli',
      wc_reseller: 'Vous passez par un revendeur ? <b>Donnez-lui ces deux codes.</b>',
      wc_mac: 'Adresse MAC', wc_code: 'Code appareil', wc_k_choose: 'Choisir', wc_k_ok: 'Valider',
      wc_foot: 'Ces codes restent dans Réglages › Compte et playlists'
    },
    en: {
      wc_kicker: 'Welcome', wc_title: 'Activate Life Player<br>on this TV',
      wc_lead: 'Life Player works with <b>one licence per TV</b>. You can use it for free for {n} days while you buy it.',
      wc_days: 'days', wc_day: 'day', wc_until: 'Free trial until {date}', wc_ndays: '{n}-day free trial',
      wc_after: 'After this date, the app stays locked until the licence is activated.',
      wc_s1: 'Note this TV\'s code', wc_s1b: 'MAC address and device code, on the right of the screen',
      wc_s2: 'Buy the licence on {site} or from your reseller', wc_s2b: 'Scan the QR code, or give these two codes to your reseller',
      wc_s3: 'Your TV unlocks by itself', wc_s3b: 'No need to restart: activation is checked automatically',
      wc_start: 'Start the free trial', wc_have: 'I already have a licence', wc_checking: 'Checking…',
      wc_not_active: 'This TV is not activated yet. After purchase, activation can take a few minutes.',
      wc_card_k: 'Activate this TV', wc_card_t: 'Scan with your phone',
      wc_card_h: 'The activation page opens with this TV\'s code already filled in',
      wc_reseller: 'Buying from a reseller? <b>Give them these two codes.</b>',
      wc_mac: 'MAC address', wc_code: 'Device code', wc_k_choose: 'Choose', wc_k_ok: 'Confirm',
      wc_foot: 'These codes stay in Settings › Account and playlists'
    }
  });

  var CSS = [
    '.wc{position:absolute;inset:0;overflow:hidden;color:#f6eedd;background:radial-gradient(1300px 760px at 80% -12%,rgba(139,92,199,.28),transparent 60%),radial-gradient(1000px 640px at 5% 115%,rgba(226,184,90,.10),transparent 60%),#0b0612}',
    '.wc .k{font-size:20px;letter-spacing:3px;text-transform:uppercase;color:#e2b85a;font-weight:700}',
    '.wc-logo{position:absolute;left:80px;top:22px;display:flex;align-items:center;gap:14px}.wc-logo img{height:74px}.wc-logo .w{height:34px}',
    '.wc-left{position:absolute;left:80px;top:132px;width:1060px}',
    '.wc h1{font-size:56px;font-weight:800;line-height:1.08;letter-spacing:-1px;margin:14px 0 0}',
    '.wc-lead{font-size:26px;color:#d9cfc0;margin-top:14px;line-height:1.45}.wc-lead b{color:#e2b85a}',
    '.wc-trial{display:flex;align-items:center;gap:36px;margin-top:28px;padding:24px 34px;border-radius:26px;background:linear-gradient(120deg,#2a1745,#1a1029 60%,#24163a);border:1px solid rgba(226,184,90,.4)}',
    '.wc-ring{width:150px;height:150px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;box-shadow:0 10px 34px rgba(226,184,90,.3)}',
    '.wc-ring>div{width:122px;height:122px;border-radius:50%;background:#1d1130;display:flex;flex-direction:column;align-items:center;justify-content:center}',
    '.wc-ring b{font-size:56px;line-height:1;color:#e2b85a}.wc-ring small{font-size:18px;color:#b4a99c;margin-top:2px}',
    '.wc-trial .t{font-size:34px;font-weight:700}.wc-trial .d{font-size:23px;color:#b4a99c;margin-top:8px;line-height:1.4}',
    '.wc-days{display:flex;gap:8px;margin-top:16px}.wc-days i{width:58px;height:10px;border-radius:5px;background:#e2b85a}.wc-days i.l{background:rgba(255,255,255,.12)}',
    '.wc-steps{margin-top:28px}.wc-st{display:flex;align-items:center;gap:26px;margin-bottom:16px}',
    '.wc-st .n{width:60px;height:60px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:800;color:#e2b85a;border:2px solid #e2b85a;background:rgba(226,184,90,.08)}',
    '.wc-st .h{font-size:28px;font-weight:700}.wc-st .p{font-size:22px;color:#b4a99c;margin-top:4px}',
    '.wc-msg{font-size:23px;color:#e2b85a;margin-top:6px;min-height:30px}',
    '.wc-acts{display:flex;gap:22px;margin-top:10px}',
    '.wc-card{position:absolute;right:90px;top:120px;width:610px;padding:36px 48px;border-radius:30px;background:linear-gradient(180deg,#221438,#160d24);border:1px solid rgba(226,184,90,.35);box-shadow:0 30px 80px rgba(0,0,0,.55);text-align:center}',
    '.wc-card h2{font-size:34px;font-weight:800;margin:10px 0 0}.wc-card p{font-size:22px;color:#b4a99c;margin:12px 0 0;line-height:1.4}',
    '.wc-qr{width:250px;height:250px;margin:24px auto 0;border-radius:20px;background:#fff;padding:14px;box-sizing:border-box;display:flex;align-items:center;justify-content:center}',
    '.wc-qr img,.wc-qr canvas,.wc-qr>*{width:222px!important;height:222px!important}',
    '.wc-site{margin-top:24px;font-size:28px;font-weight:800;color:#e2b85a}',
    '.wc-id{margin-top:12px;padding:12px 14px;border-radius:18px;background:rgba(255,255,255,.04);border:1px solid rgba(226,184,90,.16)}',
    '.wc-id span{display:block;font-size:18px;color:#b4a99c;text-transform:uppercase;letter-spacing:2px}.wc-id b{display:block;font-size:30px;margin-top:8px;font-family:Consolas,monospace;letter-spacing:2px}',
    '.wc-or{margin-top:22px;font-size:21px;color:#b4a99c;line-height:1.35}.wc-or b{color:#f6eedd}',
    '.wc-foot{position:absolute;left:0;right:0;bottom:0;height:66px;display:flex;align-items:center;gap:44px;padding:0 70px;border-top:1px solid rgba(226,184,90,.16);font-size:21px;color:#b4a99c}',
    '.wc-foot b{display:inline-block;padding:3px 12px;border-radius:8px;background:#231536;color:#f6eedd;margin-right:10px;font-size:19px}'
  ].join('\n');
  function injectCss() {
    if (document.getElementById('wc-css')) return;
    var s = document.createElement('style'); s.id = 'wc-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  function html(tag, cls, h) { var e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = U.themeColors(h); return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  App.register('welcome', {
    render: function () {
      injectCss();
      var a = Panel.state.access, now = Date.now();
      var expMs = a && a.expires ? a.expires * 1000 : null;
      var left = expMs ? Math.max(0, Math.ceil((expMs - now) / 86400000)) : 7;
      var total = Math.max(7, left);
      var site = Panel.siteLabel;
      var root = el('div.wc');
      var logo = el('div.wc-logo', null, [el('img', { src: 'img/logo_mark.png' }), el('img.w', { src: 'img/logo_word.png' })]);

      var ring = el('div.wc-ring', { style: { background: 'conic-gradient(#e2b85a 0 ' + Math.round(100 * left / total) + '%,rgba(255,255,255,.08) 0)' } },
        [html('div', '', '<b>' + left + '</b><small>' + esc(T(left > 1 ? 'wc_days' : 'wc_day')) + '</small>')]);
      var bars = el('div.wc-days');
      for (var i = 0; i < Math.min(total, 14); i++) bars.appendChild(el('i' + (i < left ? '' : '.l')));
      var trial = el('div.wc-trial', null, [ring, el('div', null, [
        el('div.t', { text: expMs ? T('wc_until', { date: U.dateStr(expMs) }) : T('wc_ndays', { n: total }) }),
        el('div.d', { text: T('wc_after') }), bars])]);
      function step(n, h, p) { return el('div.wc-st', null, [el('div.n', { text: String(n) }), el('div', null, [el('div.h', { text: h }), el('div.p', { text: p })])]); }
      var msg = el('div.wc-msg');
      var start = UI.button(T('wc_start'), '▶', { primary: true, onSelect: function () { App.welcomeDone(); } });
      var have = UI.button(T('wc_have'), '✓', { onSelect: function () {
        msg.textContent = T('wc_checking');
        Promise.resolve(Panel.hello(App.state.source, function () {})).then(function () {
          if (!Panel.inTrial()) App.welcomeDone(); else msg.textContent = T('wc_not_active');
        }, function () { msg.textContent = T('wc_not_active'); });
      } });
      root.appendChild(logo);
      root.appendChild(el('div.wc-left', null, [
        el('div.k', { text: T('wc_kicker') }),
        html('h1', '', T('wc_title')),
        html('div', 'wc-lead', T('wc_lead', { n: total })),
        trial,
        el('div.wc-steps', null, [step(1, T('wc_s1'), T('wc_s1b')), step(2, T('wc_s2', { site: site }), T('wc_s2b')), step(3, T('wc_s3'), T('wc_s3b'))]),
        msg,
        el('div.wc-acts', null, [start, have])
      ]));
      var qrBox = el('div.wc-qr'); var q = UI.qr(Panel.activationUrl(), 222); if (q) qrBox.appendChild(q);
      root.appendChild(el('div.wc-card', null, [
        el('div.k', { text: T('wc_card_k') }), el('h2', { text: T('wc_card_t') }), el('p', { text: T('wc_card_h') }),
        qrBox, el('div.wc-site', { text: site + '/activation' }),
        html('div', 'wc-id', '<span>' + esc(T('wc_mac')) + '</span><b>' + esc(Panel.mac) + '</b>'),
        html('div', 'wc-id', '<span>' + esc(T('wc_code')) + '</span><b style="color:#e2b85a">' + esc(Panel.code.slice(0, 3) + ' ' + Panel.code.slice(3)) + '</b>'),
        html('div', 'wc-or', T('wc_reseller'))
      ]));
      root.appendChild(html('div', 'wc-foot', '<div><b>◄ ►</b>' + esc(T('wc_k_choose')) + '</div><div><b>OK</b>' + esc(T('wc_k_ok')) +
        '</div><div style="margin-left:auto">' + esc(T('wc_foot')) + '</div>'));
      this._start = start;
      return root;
    },
    firstFocus: function () { return this._start; },
    key: function (k) {
      if (k === 'back') { App.welcomeDone(); return true; }
      return false;
    }
  });
})();
;
/* Life Player · écran « TV en direct » : catégories, chaînes, aperçu vidéo et programme (EPG).
   Compatible télés Samsung 2018+ (Chromium 56) : pas de ?. ni ??, pas d'async/await, pas de ...objet. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      live_title: 'Direct',
      live_help: 'OK : aperçu · OK 2 fois : plein écran · Appui long : favori · CH +/− : changer',
      live_categories: 'Catégories',
      live_channels: 'Chaînes',
      live_favorites: '★ Favoris',
      live_all: 'Toutes les chaînes',
      live_recent: '↺ Récemment regardés',
      live_recent_empty: 'Aucune chaîne regardée pour l\'instant — les dernières chaînes vues en plein écran s\'afficheront ici',
      live_fav_empty: 'Aucune chaîne en favori — appui long sur OK sur une chaîne pour l\'ajouter',
      live_cat_empty: 'Aucune chaîne dans cette catégorie',
      live_no_channels: 'Aucune chaîne en direct dans cette playlist.',
      live_preview_hint: '▶ OK : aperçu · OK 2 fois : plein écran',
      live_preview_loading: 'Chargement de la chaîne…',
      live_preview_error: 'Impossible de lire cette chaîne.',
      live_now: 'En ce moment',
      live_next: 'À suivre',
      live_epg_loading: 'Chargement du programme…',
      live_epg_none: 'Programme indisponible pour cette chaîne',
      live_pick_channel: 'Choisissez une chaîne pour voir son programme',
      live_no_number: 'Pas de chaîne n° {n} dans cette liste',
      live_replay: 'Replay',
      live_badge: 'DIRECT', live_loading_channels: 'Chargement des chaînes…'
    },
    en: {
      live_title: 'Live',
      live_help: 'OK: preview · OK twice: full screen · Long press: favorite · CH +/−: switch',
      live_categories: 'Categories',
      live_channels: 'Channels',
      live_favorites: '★ Favorites',
      live_all: 'All channels',
      live_recent: '↺ Recently watched',
      live_recent_empty: 'No channel watched yet — the last channels you watch full screen will show up here',
      live_fav_empty: 'No favorite channels yet — long press OK on a channel to add it',
      live_cat_empty: 'No channels in this category',
      live_no_channels: 'No live channels in this playlist.',
      live_preview_hint: '▶ OK: preview · OK twice: full screen',
      live_preview_loading: 'Loading channel…',
      live_preview_error: 'This channel cannot be played.',
      live_now: 'On now',
      live_next: 'Up next',
      live_epg_loading: 'Loading programme guide…',
      live_epg_none: 'No programme guide for this channel',
      live_pick_channel: 'Pick a channel to see its programme',
      live_no_number: 'No channel number {n} in this list',
      live_replay: 'Catch-up',
      live_badge: 'LIVE', live_loading_channels: 'Loading channels…'
    }
  });

  /* ------------------------------------------------------------------ Mise en page (1920 × 1080) */
  // Version sombre et homogène : colonnes collées, séparées par un trait fin, barre d'icônes à gauche
  var M = 0, RAIL = 120, TOP = 112, BOTTOM = 1080, LINE = 2;
  var COLH = BOTTOM - TOP;                         // 968
  // Mêmes largeurs qu'Android : groupes, chaînes, puis aperçu + programme
  var CAT = { x: RAIL + LINE, w: 500 };
  var CHN = { x: CAT.x + CAT.w + LINE, w: 680 };
  var RIGHT = { x: CHN.x + CHN.w + LINE };
  RIGHT.w = 1920 - RIGHT.x;
  var PREV = { x: RIGHT.x, y: TOP, w: RIGHT.w, h: Math.round(RIGHT.w * 9 / 16) };
  var PROG = { y: PREV.y + PREV.h + LINE };
  PROG.h = BOTTOM - PROG.y;
  var LIST_PAD = 0, LIST_TITLE = 0;
  var LISTH = COLH - LIST_PAD * 2 - LIST_TITLE;    // 810
  var FAV_ID = '__fav', ALL_ID = '__all', RECENT_ID = '__recent';

  function injectCss() {
    if (document.getElementById('css-live')) return;
    var css = [
      '.lv-help { position:absolute; left:' + M + 'px; right:' + M + 'px; top:122px; height:40px; display:flex; align-items:center; color:var(--muted); font-size:22px; }',
      '.lv-help b { color:var(--accent); font-weight:700; }',
      '.lv-col { position:absolute; top:' + TOP + 'px; height:' + COLH + 'px; padding:' + LIST_PAD + 'px; }',
      '.lv-coltitle { height:' + LIST_TITLE + 'px; display:flex; align-items:center; gap:12px; padding:0 8px; font-size:22px; font-weight:700; color:var(--muted); text-transform:uppercase; letter-spacing:1px; }',
      '.lv-coltitle .lv-catname { color:var(--accent); text-transform:none; letter-spacing:0; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }',
      '.lv-empty { position:absolute; left:0; right:0; top:0; padding:60px 34px; text-align:center; color:var(--muted); font-size:26px; line-height:1.5; }',
      '.lv-preview { position:absolute; left:' + PREV.x + 'px; top:' + PREV.y + 'px; width:' + PREV.w + 'px; height:' + PREV.h + 'px; background:#000; border-radius:18px; border:2px solid var(--violet); overflow:hidden; }',
      '.lv-preview.playing { background:transparent; border-color:var(--accent); }',
      '.lv-preview .lv-hint { position:absolute; left:0; top:0; right:0; bottom:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:22px; color:var(--muted); font-size:28px; text-align:center; padding:40px; }',
      '.lv-preview .lv-hint .lv-big { font-size:84px; color:var(--accent); line-height:1; }',
      '.lv-preview.playing .lv-hint, .lv-preview.err .lv-hint { display:none; }',
      '.lv-preview.err .lv-state { color:var(--danger); }',
      '.lv-preview .lv-state { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); background:rgba(11,6,18,.85); border-radius:14px; padding:14px 26px; font-size:26px; display:none; white-space:nowrap; }',
      '.lv-preview .lv-state.on { display:block; }',
      '.lv-preview .lv-tag { position:absolute; left:16px; top:16px; max-width:70%; background:rgba(11,6,18,.8); border-radius:10px; padding:6px 16px; font-size:22px; font-weight:700; display:none; }',
      '.lv-preview.playing .lv-tag { display:block; }',
      '.lv-number { position:absolute; right:' + (M + 30) + 'px; top:' + (TOP + 24) + 'px; min-width:180px; padding:10px 34px; text-align:center; background:rgba(26,11,46,.92); border:4px solid var(--accent); border-radius:20px; color:var(--accent); font-size:110px; font-weight:800; line-height:1.1; display:none; z-index:5; }',
      '.lv-number.on { display:block; }',
      '.lv-prog { position:absolute; left:' + RIGHT.x + 'px; top:' + PROG.y + 'px; width:' + RIGHT.w + 'px; height:' + PROG.h + 'px; padding:22px 28px; }',
      '.lv-prog .lv-ch { display:flex; align-items:center; gap:18px; margin-bottom:10px; }',
      '.lv-prog .lv-ch .logo { width:96px; height:56px; border-radius:8px; background:#0b0e14; flex:0 0 96px; display:flex; align-items:center; justify-content:center; overflow:hidden; color:var(--muted); font-weight:800; }',
      '.lv-prog .lv-ch .logo img { max-width:86px; max-height:50px; }',
      '.lv-prog .lv-chname { font-size:30px; font-weight:800; flex:1; min-width:0; }',
      '.lv-prog .lv-label { color:var(--accent); font-size:20px; font-weight:700; text-transform:uppercase; letter-spacing:1px; margin-bottom:4px; }',
      '.lv-prog .lv-ptitle { font-size:28px; font-weight:700; }',
      '.lv-prog .lv-time { display:flex; align-items:center; gap:16px; margin:6px 0 8px; color:var(--muted); font-size:22px; }',
      '.lv-prog .lv-time .progress { flex:1; }',
      '.lv-prog .lv-desc { color:var(--muted); font-size:21px; line-height:1.35; max-height:57px; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; }',
      '.lv-prog .lv-nextrow { display:flex; gap:18px; font-size:23px; margin-top:4px; }',
      '.lv-prog .lv-nextrow .lv-h { color:var(--accent); font-weight:700; min-width:76px; }',
      '.lv-prog .lv-sep { height:8px; }',
      '.lv-prog .lv-info { color:var(--muted); font-size:24px; margin-top:24px; }',
      /* --- Version sombre et homogène : un seul fond, colonnes séparées par des traits fins --- */
      '.lv-screen { background:transparent; }',
      '.lv-screen .lv-bg { position:absolute; left:0; top:0; right:0; bottom:0; background:#0a0412; }',
      '.lv-screen .header { background:#0a0412; border-bottom:2px solid #24143a; position:relative; }',
      '.lv-screen .lv-help, .lv-screen .lv-coltitle { display:none; }',
      '.lv-screen .panel { background:transparent; border:0; border-radius:0; }',
      '.lv-screen .lv-col { border-right:2px solid #24143a; }',
      '.lv-rail { position:absolute; left:0; top:' + TOP + 'px; width:' + RAIL + 'px; bottom:0; border-right:2px solid #24143a; display:flex; flex-direction:column; align-items:center; padding-top:16px; }',
      '.lv-rail .rk { width:74px; height:74px; border-radius:50%; display:flex; align-items:center; justify-content:center; margin-bottom:12px; position:relative; }',
      '.lv-rail .rk .pico { width:74px; height:74px; }',
      '.lv-rail .rk .pico .bg { fill:transparent; }',
      '.lv-rail .rk .pico .ring { opacity:0; }',
      '.lv-rail .rk.on .pico .bg { fill:#3a1a5e; }',
      '.lv-rail .rk.focused .pico .bg { fill:url(#lpGold); }',
      '.lv-rail .rk.focused { transform:scale(1.1); }',
      '.lv-rail .rk .lbl { display:none; }',
      '.lv-rail .rk.focused .lbl { display:block; position:absolute; left:98px; top:50%; transform:translateY(-50%); white-space:nowrap; font-size:24px; font-weight:800; letter-spacing:.5px; color:#e2b85a; background:linear-gradient(180deg,#2c1748,#140a22); border:2px solid #e2b85a; padding:10px 22px; border-radius:14px; box-shadow:0 10px 28px rgba(0,0,0,.65), inset 0 1px 0 rgba(255,233,163,.25); z-index:6; }',
      '.lv-rail .rk.focused .lbl:before { content:""; position:absolute; left:-11px; top:50%; margin-top:-9px; border-top:9px solid transparent; border-bottom:9px solid transparent; border-right:9px solid #e2b85a; }',
      '.lv-screen .row-item { border-radius:0; border:0; border-bottom:2px solid #1c0f2e; margin:0; background:transparent; box-shadow:none; position:relative; }',
      '.lv-screen .row-item.selected { background:#3a1a5e; box-shadow:inset 6px 0 0 #e2b85a; }',
      '.lv-screen .row-item.focused { color:var(--on-accent); border-bottom-color:#7a4a10; ' +
        'background:linear-gradient(180deg, #f8e7b0 0%, #e2b85a 48%, #f2ad25 52%, #b07a22 100%); box-shadow:inset 0 2px 0 rgba(255,255,255,.75), inset 0 -3px 0 rgba(120,60,0,.5); }',
      '.lv-screen .row-item.focused:before { content:""; position:absolute; left:0; right:0; top:0; height:46%; background:rgba(255,255,255,.2); pointer-events:none; }',
      '.lv-cats .row-item { height:88px; }',
      '.lv-chans .row-item { height:96px; }',
      '.lv-screen .row-item .num { min-width:56px; border-radius:8px; background:#2a1a40; color:var(--accent); }',
      '.lv-screen .row-item.selected .num { background:linear-gradient(180deg, #f8e7b0, #e2b85a 50%, #b07a22); color:var(--on-accent); }',
      '.lv-screen .row-item.focused .num { background:var(--on-accent); color:var(--accent); }',
      '.lv-screen .row-item .logo { background:#05020a; }',
      '.lv-screen .lv-preview { border:0; border-radius:0; border-bottom:2px solid #24143a; }',
      '.lv-screen .lv-preview.playing:before { content:attr(data-live); position:absolute; left:18px; top:18px; z-index:2; padding:4px 16px; border-radius:8px; ' +
        'background:linear-gradient(180deg, #f8e7b0, #e2b85a 50%, #b07a22); color:var(--on-accent); font-size:22px; font-weight:800; }',
      '.lv-screen .lv-preview .lv-tag { left:0; right:0; top:auto; bottom:0; max-width:none; border-radius:0; padding:14px 22px; background:linear-gradient(180deg, transparent, rgba(0,0,0,.85)); }',
      '.lv-screen .lv-prog { padding:20px 24px; }',
      '.lv-screen .lv-prog .lv-cur { background:#3a1a5e; box-shadow:inset 6px 0 0 #e2b85a; padding:14px 18px 14px 26px; margin-bottom:8px; }',
      '.lv-screen .lv-prog .lv-nextrow { justify-content:space-between; border-bottom:2px solid #1c0f2e; padding:10px 10px; margin:0; }',
      '.lv-screen .lv-prog .lv-nextrow .lv-h { order:2; color:var(--muted); font-weight:400; text-align:right; min-width:0; white-space:nowrap; margin-left:16px; }',
      /* ---- comme Android ---- */
      '.header .hcat { margin-left:26px; font-size:28px; color:var(--muted); max-width:560px; }',
      '.lv-chans .row-item > div > .ellipsis { font-size:28px; }',
      '.lv-chans .row-item .ctag { font-size:18px; padding:4px 8px; border-radius:6px; vertical-align:4px; margin-right:16px; }',
      '.lv-chans .row-item .num { font-size:26px; }',
      '.lv-screen .lv-prog { padding:22px 26px; }',
      '.lv-prog .lv-ch { margin-bottom:16px; gap:20px; }',
      '.lv-prog .lv-medal { min-width:64px; padding:6px 14px; text-align:center; border-radius:10px; font-size:28px; font-weight:800; color:#1a0b2e; background:linear-gradient(180deg,#f8e7b0,#e2b85a 50%,#b07a22); }',
      '.lv-prog .lv-chname { font-size:30px; }',
      '.lv-screen .lv-prog .lv-cur { padding:20px 24px 20px 30px; margin-bottom:10px; }',
      '.lv-prog .lv-ctop { display:flex; align-items:center; }',
      '.lv-prog .lv-ctop .lv-ptitle { flex:1; min-width:0; font-size:30px; font-weight:800; }',
      '.lv-prog .lv-ptime { margin-left:18px; color:var(--accent); font-size:26px; font-weight:800; white-space:nowrap; }',
      '.lv-prog .lv-cur .lv-desc { margin-top:10px; font-size:26px; color:#d9cfe6; max-height:none; display:block; }',
      '.lv-prog .lv-cur .progress { margin-top:16px; height:8px; background:rgba(255,255,255,.12); }',
      '.lv-screen .lv-prog .lv-nextrow { padding:20px 10px; font-size:28px; }',
      '.lv-screen .lv-prog .lv-nextrow .lv-h { font-size:26px; }'
    ].join('\n');
    document.head.appendChild(el('style#css-live', { text: css }));
  }

  /* ------------------------------------------------------------------ EPG */
  function nowProg(list, now) {
    if (!list) return -1;
    for (var i = 0; i < list.length; i++) if (list[i].start <= now && now < list[i].end) return i;
    return -1;
  }
  function cachedEpg(ch) { var e = App.state.epg[ch.id]; return e ? e.list : null; }
  function nowTitle(ch) {
    var list = cachedEpg(ch);
    var i = nowProg(list, Date.now());
    return i >= 0 ? list[i].title : null;
  }

  // Partagé avec l'écran Guide TV (même habillage que le Direct, comme sur Android)
  window.LPLive = { css: function () { injectCss(); } };

  var S = null;   // instance de l'écran affiché

  function render(params, entry) {
    injectCss();
    if (S) cleanup(S);
    var s = S = {
      data: null, byCat: {}, cats: [], catId: null, channels: [],
      previewId: null, previewIdx: -1, previewErr: false,
      epgTimer: null, progTimer: null, numTimer: null, numBuf: '', progCh: null, alive: true
    };
    var restore = (entry && entry.restore) || null;
    var sel = restore || App.state.liveSel || null;

    var root = el('div.lv-screen', { style: { position: 'absolute', left: '0', top: '0', right: '0', bottom: '0' } });
    // Fond dans un calque à part, percé à l'endroit de l'aperçu (sinon la vidéo de la télé est cachée)
    var bgLayer = s.bgLayer = el('div.lv-bg');
    root.appendChild(bgLayer);
    var hdr = UI.header(T('live_title'));
    // Comme Android : nom du groupe affiché à côté de « Direct »
    s.hdrCat = el('div.hcat.ellipsis');
    var sec = hdr.querySelector('.section');
    if (sec && sec.nextSibling) hdr.insertBefore(s.hdrCat, sec.nextSibling); else hdr.appendChild(s.hdrCat);
    root.appendChild(hdr);
    root.appendChild(el('div.lv-help', { text: T('live_help') }));

    /* --- barre d'icônes : changer de rubrique sans repasser par l'accueil */
    s.rail = window.LPRail('live');
    root.appendChild(s.rail);

    /* --- colonne 1 : catégories */
    s.catList = new UI.VList({
      height: LISTH, rowH: 88, items: [],
      idOf: function (c) { return c.id; },
      render: function (c, i, st) { return UI.categoryRow(c.name, c.count, st); },
      onFocus: function (c) { selectCategory(c.id, false); },
      onSelect: function (c) { selectCategory(c.id, false); if (s.channels.length) Nav.focus(s.chanList); }
    });
    s.catTitle = el('div.lv-coltitle', { text: T('live_categories') });
    var catCol = el('div.panel.lv-col.lv-cats', { style: { left: CAT.x + 'px', width: CAT.w + 'px' } }, [s.catTitle, s.catList.el]);

    /* --- colonne 2 : chaînes */
    s.chanList = new UI.VList({
      height: LISTH, rowH: 96, items: [],
      idOf: function (c) { return c.id; },
      render: function (c, i, st) { return UI.channelRow(c, i, st, { fav: App.isFav(c) }); },
      empty: function () { return el('div.lv-empty', { text: s.catId === FAV_ID ? T('live_fav_empty') : s.catId === RECENT_ID ? T('live_recent_empty') : T('live_cat_empty') }); },
      onFocus: function (c, i) { channelFocused(c, i); },
      onSelect: function (c, i) { channelOk(c, i); },
      onLong: function (c) { toggleFav(c); }
    });
    s.chanName = el('span.lv-catname');
    var chanCol = el('div.panel.lv-col.lv-chans', { style: { left: CHN.x + 'px', width: CHN.w + 'px' } }, [
      el('div.lv-coltitle', null, [el('span', { text: T('live_channels') }), el('span', { text: '·' }), s.chanName]),
      s.chanList.el
    ]);

    /* --- colonne 3 : aperçu + programme */
    s.prevState = el('div.lv-state');
    s.prevTag = el('div.lv-tag.ellipsis');
    s.preview = el('div.lv-preview', { 'data-live': T('live_badge') }, [
      el('div.lv-hint', null, [el('div.lv-big', { text: '▶' }), el('div', { text: T('live_preview_hint') })]),
      s.prevTag, s.prevState
    ]);
    s.prog = el('div.panel.lv-prog');
    s.numBox = el('div.lv-number');

    s.body = el('div', { style: { display: 'none' } }, [catCol, chanCol, s.preview, s.prog, s.numBox]);
    root.appendChild(s.body);
    s.msg = el('div', { style: { position: 'absolute', left: '0', right: '0', top: '110px', bottom: '0' } }, [window.LPLoader(T('live_loading_channels'), 'live')]);
    root.appendChild(s.msg);
    s.root = root;
    renderProgram(null);

    // Aperçu de l'accueil laissé ouvert pour être repris : on le coupe s'il ne l'est pas (sinon le son continuerait)
    function dropHomeStream() { if (params && params.preview && !(App.current && App.current.name === 'playback')) { Player.stop(); Player.setRect(null); } }
    App.catalog('live').then(function (data) {
      if (!s.alive) { dropHomeStream(); return; }
      loaded(data, sel, restore, params);
    }, function (e) {
      dropHomeStream();
      if (!s.alive) return;
      s.msg.innerHTML = '';
      s.msg.appendChild(UI.message(Net.friendly(e), 'danger'));
    });

    return root;
  }

  /* ------------------------------------------------------------------ Données */
  function loaded(data, sel, restore, params) {
    var s = S;
    s.data = data;
    var items = (data && data.items) || [];
    if (!items.length) {
      s.msg.innerHTML = '';
      s.msg.appendChild(UI.message(T('live_no_channels')));
      return;
    }
    var byCat = {};
    items.forEach(function (it) { (byCat[it.cat] || (byCat[it.cat] = [])).push(it); });
    s.byCat = byCat;
    var cats = [{ id: FAV_ID, name: T('live_favorites'), count: 0 }, { id: RECENT_ID, name: T('live_recent'), count: recentItems(items).length },
      { id: ALL_ID, name: T('live_all'), count: items.length }];
    ((data && data.categories) || []).forEach(function (c) {
      var n = byCat[c.id] ? byCat[c.id].length : 0;
      if (n > 0) cats.push({ id: c.id, name: c.name, count: n });
    });
    s.cats = cats;
    updateFavCount();

    s.msg.style.display = 'none';
    s.body.style.display = 'block';

    // catégorie de départ : celle mémorisée, sinon favoris (s'il y en a), sinon toutes
    var catIdx = -1;
    if (sel && sel.cat) for (var i = 0; i < cats.length; i++) if (cats[i].id === sel.cat) { catIdx = i; break; }
    if (catIdx < 0) catIdx = cats[0].count > 0 ? 0 : 2;
    s.catList.setItems(cats);
    s.catList.setIndex(catIdx);
    selectCategory(cats[catIdx].id, true);

    var chIdx = -1;
    if (sel && sel.id) for (var j = 0; j < s.channels.length; j++) if (s.channels[j].id === sel.id) { chIdx = j; break; }
    // Chaîne absente du groupe noté (favori retiré, groupe changé…) : on la cherche dans « Toutes les chaînes »
    if (chIdx < 0 && sel && sel.id && s.catId !== ALL_ID) {
      var all = s.data && s.data.items || [];
      for (var k = 0; k < all.length; k++) if (all[k].id === sel.id) {
        for (var a = 0; a < cats.length; a++) if (cats[a].id === ALL_ID) { s.catList.setIndex(a); break; }
        selectCategory(ALL_ID, true); chIdx = k; break;
      }
    }
    if (chIdx >= 0) s.chanList.setIndex(chIdx);
    var fromHome = params && params.preview && chIdx >= 0;

    var focusCats = !s.channels.length || chIdx < 0 || (restore && restore.focus === 'cats');
    Nav.focus(focusCats ? s.catList : s.chanList);
    s.catList.redraw(); s.chanList.redraw();
    if (s.channels.length) channelFocused(s.chanList.item(), s.chanList.index);
    if ((restore && restore.preview && chIdx >= 0) || fromHome) startPreview(s.channels[chIdx], chIdx);
    else if (params && params.preview) { Player.stop(); Player.setRect(null); }   // aperçu de l'accueil non repris

    s.progTimer = setInterval(function () {
      if (!s.alive || !s.root.isConnected) return;
      if (s.progCh) renderProgram(s.progCh);
      s.chanList.redraw();
    }, 30000);
  }

  function favItems() {
    var items = (S.data && S.data.items) || [];
    return items.filter(function (it) { return App.isFav(it); });
  }

  /** Chaînes récemment regardées (plein écran), la plus récente d'abord. */
  function recentItems(items) {
    var byId = {};
    items.forEach(function (it) { byId[it.id] = it; });
    return App.history.recentLive().map(function (id) { return byId[id]; }).filter(function (x) { return !!x; });
  }

  function updateFavCount() {
    if (S.cats.length) S.cats[0].count = favItems().length;
  }

  function listFor(catId) {
    if (catId === FAV_ID) return favItems();
    if (catId === RECENT_ID) return recentItems(S.data.items);
    if (catId === ALL_ID) return S.data.items;
    return S.byCat[catId] || [];
  }

  function selectCategory(catId, force) {
    var s = S;
    if (!s.data || (!force && s.catId === catId)) return;
    s.catId = catId;
    s.catList.selectedId = catId;
    s.catList.redraw();
    s.channels = listFor(catId);
    s.chanList.setItems(s.channels);
    var c = null;
    for (var i = 0; i < s.cats.length; i++) if (s.cats[i].id === catId) { c = s.cats[i]; break; }
    s.chanName.textContent = c ? c.name : '';
    if (s.hdrCat) s.hdrCat.textContent = c ? String(c.name).replace(/^[★▶✦↺⟲]\s*/, '') : '';
    s.previewIdx = indexOfId(s.previewId);
    remember();
  }

  function indexOfId(id) {
    if (id === null) return -1;
    var list = S.channels;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return i;
    return -1;
  }

  function remember() {
    var s = S;
    var ch = s.chanList.item();
    App.state.liveSel = { cat: s.catId, id: ch ? ch.id : null };
  }

  /* ------------------------------------------------------------------ Chaînes */
  function channelFocused(ch, i) {
    var s = S;
    if (!ch) return;
    remember();
    renderProgram(ch);
    clearTimeout(s.epgTimer);
    s.epgTimer = setTimeout(function () {
      if (!s.alive) return;
      App.epg(ch).then(function () {
        if (!s.alive) return;
        if (s.progCh && s.progCh.id === ch.id) renderProgram(ch);
        s.chanList.redraw();
      });
    }, 300);
  }

  function channelOk(ch, i) {
    var s = S;
    if (!ch) return;
    if (s.previewId === ch.id && Player.state !== 'idle' && !s.previewErr) fullscreen(i);
    else startPreview(ch, i);
  }

  function toggleFav(ch) {
    var s = S;
    if (!ch) return;
    App.toggleFav(ch);
    updateFavCount();
    s.catList.redraw();
    if (s.catId === FAV_ID) {
      s.channels = favItems();
      s.chanList.setItems(s.channels, true);
      s.previewIdx = indexOfId(s.previewId);
      var cur = s.chanList.item();
      if (cur) channelFocused(cur, s.chanList.index); else renderProgram(null);
    } else {
      s.chanList.redraw();
      if (s.progCh && s.progCh.id === ch.id) renderProgram(s.progCh);
    }
  }

  function fullscreen(i) {
    var s = S;
    if (!s.channels.length) return;
    i = Math.max(0, Math.min(i, s.channels.length - 1));
    var list = s.channels.map(function (c) { return { title: U.splitTitle(c.name).title, url: c.url, logo: c.logo, item: c }; });
    s.fsIdx = i;
    App.go('playback', { list: list, index: i, live: true });
  }

  /* ------------------------------------------------------------------ Aperçu */
  function startPreview(ch, i) {
    var s = S;
    s.previewId = ch.id; s.previewIdx = i; s.previewErr = false;
    s.chanList.selectedId = ch.id;
    s.chanList.redraw();
    s.prevTag.textContent = (i + 1) + '  ' + U.splitTitle(ch.name).title;
    s.preview.classList.remove('err');
    s.preview.classList.add('playing');
    setPrevState(T('live_preview_loading'));
    Player.setRect({ x: PREV.x, y: PREV.y, w: PREV.w, h: PREV.h });
    UI.videoHole(s.bgLayer, PREV);
    Player.play(ch.url, {
      onState: function (st) {
        if (!s.alive || s.previewId !== ch.id) return;
        if (st === 'playing') setPrevState(null);
        else if (st === 'buffering') setPrevState(T('live_preview_loading'));
      },
      onError: function () {
        if (!s.alive || s.previewId !== ch.id) return;
        s.previewErr = true;
        UI.videoHole(s.bgLayer, null);
        s.preview.classList.remove('playing');
        s.preview.classList.add('err');
        setPrevState(T('live_preview_error'));
      }
    }, { live: true });
    remember();
  }

  function setPrevState(text) {
    S.prevState.textContent = text || '';
    if (text) S.prevState.classList.add('on'); else S.prevState.classList.remove('on');
  }

  function stopPreview() {
    var s = S;
    if (!s) return;
    if (s.previewId !== null) {
      Player.stop();
      Player.setRect(null);
    }
    if (s.bgLayer) UI.videoHole(s.bgLayer, null);
    s.previewId = null; s.previewIdx = -1; s.previewErr = false;
    if (s.chanList) { s.chanList.selectedId = undefined; }
    if (s.preview) { s.preview.classList.remove('playing'); s.preview.classList.remove('err'); setPrevState(null); }
  }

  /** Aller à la chaîne i de la liste et la lancer en aperçu */
  function gotoChannel(i) {
    var s = S;
    if (!s.channels.length) return;
    var n = s.channels.length;
    i = ((i % n) + n) % n;
    s.chanList.setIndex(i);
    var ch = s.channels[i];
    channelFocused(ch, i);
    // Zapping CH+/CH- : la sélection suit tout de suite, mais le flux ne s'ouvre qu'après 450 ms sans
    // nouvel appui (comme en plein écran) : 10 appuis rapides = 1 seule connexion au fournisseur.
    s.previewIdx = i;
    clearTimeout(s.zapTimer);
    s.zapTimer = setTimeout(function () {
      if (!s.alive || s.channels[i] !== ch) return;
      startPreview(ch, i);
    }, 450);
  }

  /* ------------------------------------------------------------------ Saisie d'un numéro */
  function digit(d) {
    var s = S;
    if (!s.channels.length) return;
    if (s.numBuf.length >= 4) s.numBuf = '';
    s.numBuf += d;
    s.numBox.textContent = s.numBuf;
    s.numBox.classList.add('on');
    clearTimeout(s.numTimer);
    s.numTimer = setTimeout(function () {
      if (!s.alive) return;
      var n = parseInt(s.numBuf, 10);
      s.numBuf = '';
      s.numBox.classList.remove('on');
      if (n >= 1 && n <= s.channels.length) { Nav.focus(s.chanList); gotoChannel(n - 1); }
      else UI.toast(T('live_no_number', { n: isNaN(n) ? '?' : n }), 2500);
    }, 1500);
  }

  /* ------------------------------------------------------------------ Panneau programme */
  function renderProgram(ch) {
    var s = S;
    s.progCh = ch;
    var box = s.prog;
    box.innerHTML = '';
    if (!ch) { box.appendChild(el('div.lv-info', { text: T('live_pick_channel') })); return; }

    var idx = indexOfIdIn(s.channels, ch.id);
    box.appendChild(el('div.lv-ch', null, [
      idx >= 0 ? el('span.lv-medal', { text: String(idx + 1) }) : null,
      el('div.lv-chname.ellipsis', { text: U.splitTitle(ch.name).title }),
      App.isFav(ch) ? el('span.accent', { text: '★', style: { fontSize: '30px' } }) : null,
      ch.archive ? UI.chip(T('live_replay')) : null
    ]));

    var list = cachedEpg(ch);
    if (!list) { box.appendChild(el('div.lv-info', { text: T('live_epg_loading') })); return; }
    var now = Date.now();
    var ci = nowProg(list, now);
    var next = [];
    for (var i = 0; i < list.length && next.length < 4; i++) {
      if (i === ci) continue;
      if (list[i].start >= now || (ci >= 0 && list[i].start >= list[ci].end)) next.push(list[i]);
    }
    if (ci < 0 && !next.length) { box.appendChild(el('div.lv-info', { text: T('live_epg_none') })); return; }

    if (ci >= 0) {
      var p = list[ci];
      var pct = p.end > p.start ? Math.max(0, Math.min(100, (now - p.start) * 100 / (p.end - p.start))) : 0;
      box.appendChild(el('div.lv-cur', null, [
        el('div.lv-ctop', null, [
          el('div.lv-ptitle.ellipsis', { text: p.title || '—' }),
          el('span.lv-ptime', { text: U.hhmm(p.start) + ' – ' + U.hhmm(p.end) })
        ]),
        p.desc ? el('div.lv-desc.ellipsis', { text: p.desc }) : null,
        el('div.progress', null, [el('div', { style: { width: pct.toFixed(1) + '%' } })])
      ]));
    }
    next.forEach(function (n) {
      box.appendChild(el('div.lv-nextrow', null, [
        el('span.ellipsis', { text: n.title || '—', style: { flex: '1', minWidth: '0' } }),
        el('span.lv-h', { text: U.hhmm(n.start) + ' – ' + U.hhmm(n.end) })
      ]));
    });
  }
  function indexOfIdIn(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return i;
    return -1;
  }

  /* ------------------------------------------------------------------ Cycle de vie */
  function cleanup(s) {
    s.alive = false;
    clearTimeout(s.epgTimer); clearTimeout(s.numTimer); clearTimeout(s.zapTimer); clearInterval(s.progTimer);
  }

  App.register('live', {
    render: render,

    firstFocus: function () { return S && S.catList ? S.catList : null; },

    key: function (k) {
      var s = S;
      if (!s) return false;
      if (k === 'back') {
        if (s.numBuf) { clearTimeout(s.numTimer); s.numBuf = ''; s.numBox.classList.remove('on'); return true; }
        // Depuis la liste des chaînes : retour d'abord au groupe choisi (l'aperçu continue)
        if (s.data && Nav.current === s.chanList) { Nav.focus(s.catList); return true; }
        stopPreview();
        return false;                       // l'appli revient à l'écran précédent
      }
      if (!s.data || !s.channels) return false;
      if (k === 'chup' || k === 'chdown') {
        if (!s.channels.length) return true;
        var base = s.previewIdx >= 0 ? s.previewIdx : s.chanList.index;
        if (s.previewIdx < 0 && s.previewId === null) gotoChannel(base);   // rien en cours : chaîne sélectionnée
        else gotoChannel(base + (k === 'chup' ? -1 : 1));
        return true;
      }
      var m = /^digit(\d)$/.exec(k);
      if (m) { digit(m[1]); return true; }
      if (k === 'play' || k === 'playpause') {
        if (!s.channels.length) return true;
        if (Nav.current === s.chanList) fullscreen(s.chanList.index);
        else if (s.previewIdx >= 0) fullscreen(s.previewIdx);
        else fullscreen(s.chanList.index);
        return true;
      }
      return false;
    },

    saveState: function () {
      var s = S;
      if (!s) return null;
      var ch = s.chanList ? s.chanList.item() : null;
      var st = {
        cat: s.catId,
        id: ch ? ch.id : null,
        preview: s.previewId !== null && !!ch && ch.id === s.previewId,
        focus: Nav.current === s.catList ? 'cats' : 'channels'
      };
      // passage en plein écran : on garde la chaîne regardée pour la retrouver (et la relancer) au retour
      if (s.fsIdx !== undefined && s.channels[s.fsIdx]) { st.id = s.channels[s.fsIdx].id; st.preview = true; st.focus = 'channels'; }
      App.state.liveSel = { cat: st.cat, id: st.id };
      return st;
    },

    leave: function () {
      var s = S;
      if (!s) return;
      cleanup(s);
      Player.stop();
      Player.setRect(null);
      S = null;
    }
  });
})();

;
/* Life Player · films et séries : catégories à gauche, grille d'affiches à droite.
   OK = fiche · OK long = favori. La position (catégorie + affiche) est gardée dans App.state.vodSel[kind]. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      vod_movies: 'Films', vod_loading_movies: 'Chargement des films…', vod_loading_series: 'Chargement des séries…',
      vod_series: 'Séries',
      vod_favorites: '★ Favoris',
      vod_all: 'Tout', vod_all_movie: 'Tous les films', vod_all_series: 'Toutes les séries',
      vod_continue: '▶ Poursuivre la lecture', vod_hint_continue: 'OK : reprendre là où vous vous êtes arrêté',
      vod_recent: '✦ Récemment ajoutés',
      vod_continue_empty: 'Rien en cours. Les titres que vous commencez à regarder s\'afficheront ici, pour reprendre là où vous vous êtes arrêté.',
      vod_empty: 'Aucun titre dans cette catégorie.',
      vod_fav_empty: 'Aucun favori pour l\'instant. Appui long sur OK sur une affiche pour l\'ajouter.',
      vod_count: '{i} / {n}',
      vod_hint: 'OK : fiche · OK long : favori',
      vod_k_details: 'Fiche', vod_k_hold: 'OK maintenu', vod_k_fav: 'Favori', vod_k_resume: 'Reprendre',
      vod_no_source: 'Aucune playlist configurée.',
      vod_dead_short: 'Serveur hors service',
      vod_dead_bar: '⚠ Serveur du fournisseur hors service : lecture impossible'
    },
    en: {
      vod_movies: 'Movies', vod_loading_movies: 'Loading movies…', vod_loading_series: 'Loading series…',
      vod_series: 'Series',
      vod_favorites: '★ Favorites',
      vod_all: 'All', vod_all_movie: 'All movies', vod_all_series: 'All series',
      vod_continue: '▶ Continue watching', vod_hint_continue: 'OK: resume where you left off',
      vod_recent: '✦ Recently added',
      vod_continue_empty: 'Nothing in progress. Titles you start watching will show up here, to resume where you left off.',
      vod_empty: 'No title in this category.',
      vod_fav_empty: 'No favorites yet. Long-press OK on a poster to add one.',
      vod_count: '{i} / {n}',
      vod_hint: 'OK: details · Hold OK: favorite',
      vod_k_details: 'Details', vod_k_hold: 'Hold OK', vod_k_fav: 'Favorite', vod_k_resume: 'Resume',
      vod_no_source: 'No playlist configured.',
      vod_dead_short: 'Server down',
      vod_dead_bar: '⚠ Provider server down: cannot play'
    }
  });

  function injectCss() {
    if (document.getElementById('css-vod')) return;
    var s = document.createElement('style');
    s.id = 'css-vod';
    s.textContent = [
      '.vod { position:absolute; inset:0; background:var(--bg); }',
      '.vod-cats { position:absolute; left:150px; top:120px; height:960px !important; width:' + LIST_W + 'px; padding:10px 10px 10px 18px; }',
      '.vod-cats:after { content:\"\"; position:absolute; right:-24px; top:0; bottom:0; width:2px; background:#24143a; }',
      '.vod-main { position:absolute; left:' + GRID_LEFT + 'px; top:120px; width:' + GRID_W + 'px; height:950px; }',
      // Barre premium : trait doré, groupe en grand, compteur en pastille, aide sous forme de touches
      '.vod-bar { position:relative; height:56px; display:flex; align-items:center; padding:0 14px 0 30px; }',
      '.vod-bar:before { content:""; position:absolute; left:10px; top:6px; bottom:6px; width:8px; border-radius:4px; background:linear-gradient(180deg,#f8e7b0,#e2b85a 45%,#b07a22); }',
      
      '.vod-bar .cat { font-size:40px; font-weight:800; letter-spacing:.5px; color:#fff; max-width:600px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }',
      '.vod-bar .cnt { margin-left:22px; padding:4px 22px; border-radius:26px; font-size:26px; color:var(--accent); background:rgba(74,31,115,.45); border:2px solid rgba(226,184,90,.33); white-space:nowrap; }',
      '.vod-bar .cnt b { color:var(--accent); font-weight:800; }',
      '.vod-bar .cat, .vod-bar .cnt { flex:0 0 auto; }',
      '.vod-bar .hint { margin-left:auto; display:flex; align-items:center; font-size:26px; color:var(--muted); white-space:nowrap; }',
      '.vod-bar .hint.dead { color:var(--danger); font-weight:700; }',
      '.vod-bar .hint .k { display:flex; align-items:center; margin-left:30px; }',
      '.vod-bar .hint .cap { margin-right:14px; padding:6px 14px; min-width:30px; text-align:center; border-radius:10px; font-size:22px; font-weight:800; color:#1a0b2e; background:linear-gradient(180deg,#f8e7b0,#e2b85a); }',
      '.vod-msg { position:absolute; left:0; right:0; top:56px; bottom:0; }',
      '.vod-prog { position:absolute; left:0; right:0; bottom:0; height:7px; background:rgba(0,0,0,.7); }',
      '.vod-prog > div { height:100%; background:var(--accent); }'
    ].join('\n');
    document.head.appendChild(s);
  }

  var LIST_W = 460;
  // Mêmes proportions qu'Android : groupes à gauche, 4 affiches par ligne
  var GRID_LEFT = 651;
  var GRID_W = 1920 - GRID_LEFT - 30;
  var COLS = 4;
  var CELL_W = Math.floor(GRID_W / COLS);
  var CELL_H = 583;
  var POSTER_W = 293;

  var FAV = '__fav', ALL = '__all', CONT = '__continue', RECENT = '__recent';
  var S = null;   // état de l'écran affiché

  function selStore(kind) {
    var st = App.state;
    if (!st.vodSel) st.vodSel = {};
    if (!st.vodSel[kind]) st.vodSel[kind] = { cat: ALL, index: 0 };
    return st.vodSel[kind];
  }

  function save() {
    if (!S || !S.loaded) return;
    var sel = selStore(S.kind);
    sel.cat = S.catId;
    sel.index = S.grid.index;
  }

  /** « Poursuivre la lecture » : titres en cours, le plus récent d'abord (au plus 40 : recherche directe par identifiant). */
  function continueItems() {
    var m = App.history.all(), out = [], pre = S.kind + ':';
    Object.keys(m).sort(function (a, b) { return m[b].at - m[a].at; }).forEach(function (k) {
      if (k.indexOf(pre) !== 0) return;
      var it = S.byId[k.slice(pre.length)];
      if (it) out.push(it);
    });
    return out;
  }

  /** « Récemment ajoutés » : 100 derniers titres (un seul passage, sans trier tout le catalogue). */
  function recentItems(all) {
    var top = [];
    for (var i = 0; i < all.length; i++) {
      var it = all[i], a = it.added;
      if (!(a > 0) || (top.length === 100 && a <= top[99].added)) continue;
      var j = top.length < 100 ? top.length : 99;
      while (j > 0 && top[j - 1].added < a) { top[j] = top[j - 1]; j--; }
      top[j] = it;
    }
    return top;
  }

  /** Où on en est (0 → 1) d'un film / d'une série, pour la barre dorée de l'affiche. */
  function progressOf(item) {
    var p = App.history.all()[item.kind + ':' + item.id];
    return p && p.dur > 0 ? Math.min(1, p.pos / p.dur) : 0;
  }

  function itemsOf(id) {
    if (id === FAV) {   // depuis la liste des favoris (quelques dizaines) plutôt que tout le catalogue
      var pre = S.kind + ':', out = [];
      App.state.favorites.forEach(function (k) { k = String(k); var it = k.indexOf(pre) === 0 && S.byId[k.slice(pre.length)]; if (it) out.push(it); });
      return out;
    }
    if (id === CONT) return continueItems();
    if (id === RECENT) return S.recent;
    if (id === ALL) return S.all;
    return S.byCat[id] || [];
  }

  function catName(id) {
    for (var i = 0; i < S.cats.length; i++) if (S.cats[i].id === id) return S.cats[i].name;
    return '';
  }

  function updateBar() {
    // Groupe en doré (sans « ★ »/« ▶ » devant, déjà dans la liste), compteur en pastille, aide en touches
    S.catEl.textContent = String(catName(S.catId)).replace(/^[★▶✦]\s*/, '');
    S.cntEl.innerHTML = '';
    if (S.current.length) {
      S.cntEl.appendChild(el('b', { text: U.fmtInt(S.current.length) }));
    }
    S.cntEl.style.display = S.current.length ? '' : 'none';
    var dead = isDead(S.kind, S.catId);
    S.hintEl.innerHTML = '';
    S.hintEl.classList.toggle('dead', dead);
    if (dead) { S.hintEl.textContent = T('vod_dead_bar'); return; }
    function key(k, label) { return el('span.k', null, [el('span.cap', { text: k }), el('span', { text: label })]); }
    if (S.catId === CONT) S.hintEl.appendChild(key('OK', T('vod_k_resume')));
    else {
      S.hintEl.appendChild(key('OK', T('vod_k_details')));
      S.hintEl.appendChild(key(T('vod_k_hold'), T('vod_k_fav')));
    }
  }

  /* ---------------------------------------------------------------- État des catégories
     Certaines catégories du fournisseur renvoient vers un serveur qui n'existe plus.
     Aucun test en masse (le fournisseur bloque la connexion si on l'interroge trop vite) :
     une catégorie est signalée quand une de ses vidéos échoue pour de vrai alors que le compte répond,
     et le signalement disparaît dès qu'une vidéo de la catégorie se lit. Gardé 3 jours sur la télé. */
  var HEALTH_TTL = 3 * 24 * 3600000;
  function health() {
    if (!App.state.catHealth) App.state.catHealth = U.store.get('cat_health', {});
    return App.state.catHealth;
  }
  function healthKey(kind, id) { return kind + ':' + id; }
  function isDead(kind, id) {
    var h = health()[healthKey(kind, id)];
    return !!(h && h.s === 'dead' && Date.now() - h.at < HEALTH_TTL);
  }
  function markCat(kind, id, status) {
    if (!kind || !id) return;
    var h = health(), k = healthKey(kind, id);
    if (status === 'ok') { if (!h[k]) return; delete h[k]; }
    else h[k] = { s: 'dead', at: Date.now() };
    U.store.set('cat_health', h);
  }
  window.VodHealth = { mark: markCat, isDead: isDead };

  /** Affiche la catégorie id dans la grille, en se plaçant sur l'affiche index. */
  function applyCat(id, index) {
    clearTimeout(S.catTimer);
    S.catId = id;
    S.list.selectedId = id;
    S.list.redraw();
    S.current = itemsOf(id);
    S.grid.setItems(S.current);
    if (index) S.grid.setIndex(index);
    updateBar();
    save();
  }

  function resume(item) {
    if (item.kind === 'movie' && item.url) {
      if (window.LPLastVod) LPLastVod.save('movie', item.name, item.logo);
      App.go('playback', { list: [{ title: U.splitTitle(item.name).title, url: item.url, logo: item.logo, item: item }], index: 0, live: false });
    } else {
      App.go('sheet', { item: item, autoplay: true });
    }
  }

  function onLong(item, i) {
    var added = App.toggleFav(item);
    S.favCount += added ? 1 : -1;
    if (S.favCount < 0) S.favCount = 0;
    if (S.catId === FAV) {
      S.current = itemsOf(FAV);
      S.grid.setItems(S.current);
      if (S.current.length) S.grid.setIndex(Math.min(i, S.current.length - 1));
    } else {
      S.grid.redraw();
    }
    S.list.redraw();
    updateBar();
    save();
  }

  var MEMO = {};
  function buildData(data, kind) {
    var all = (data && data.items) || [];
    // Classement par catégorie, index par identifiant et « Récemment ajoutés » : calculés une fois par catalogue
    // (gardés avec lui) au lieu de repasser sur les 150 000 films à chaque ouverture de l'écran.
    var memo = MEMO[kind];
    if (!memo || memo.data !== data || memo.n !== all.length) {
      var byCat = {}, byId = {};
      for (var i = 0; i < all.length; i++) {
        var it = all[i];
        if (!it.kind) it.kind = kind;
        (byCat[it.cat] || (byCat[it.cat] = [])).push(it);
        byId[it.id] = it;
      }
      memo = { data: data, n: all.length, byCat: byCat, byId: byId, recent: recentItems(all) };
      MEMO[kind] = memo;   // à part du catalogue (qui est enregistré dans la base de la télé)
    }
    var favCount = 0, pre = kind + ':';
    App.state.favorites.forEach(function (k) { if (String(k).indexOf(pre) === 0 && memo.byId[String(k).slice(pre.length)]) favCount++; });
    S.all = all; S.byCat = memo.byCat; S.byId = memo.byId; S.recent = memo.recent;
    var byCat = memo.byCat;
    var cats = [{ id: FAV, name: T('vod_favorites') }, { id: CONT, name: T('vod_continue'), count: continueItems().length }];
    if (S.recent.length) cats.push({ id: RECENT, name: T('vod_recent'), count: S.recent.length });
    cats.push({ id: ALL, name: T(S.kind === 'series' ? 'vod_all_series' : 'vod_all_movie'), count: all.length });
    ((data && data.categories) || []).forEach(function (c) {
      var n = byCat[c.id] ? byCat[c.id].length : 0;
      if (n > 0) cats.push({ id: c.id, name: c.name, count: n });
    });
    S.cats = cats; S.favCount = favCount;
  }

  function render(params, entry) {
    injectCss();
    var kind = params.kind === 'series' ? 'series' : 'movie';
    var sel = selStore(kind);
    var restore = (entry && entry.restore) || { cat: sel.cat, index: sel.index };
    var s = S = { kind: kind, all: [], byCat: {}, byId: {}, cats: [], current: [], favCount: 0, catId: null, loaded: false, catTimer: null, left: false };

    var root = el('div.vod.lp-dark');
    root.appendChild(UI.header(T(kind === 'movie' ? 'vod_movies' : 'vod_series')));
    root.appendChild(window.LPRail(kind === 'movie' ? 'movie' : 'series'));

    // ---- Catégories
    s.list = new UI.VList({
      height: 940, rowH: 104, items: [],
      idOf: function (c) { return c.id; },
      render: function (c, i, st) {
        return UI.categoryRow(c.name, c.id === FAV ? s.favCount : c.count, st, isDead(kind, c.id) ? T('vod_dead_short') : null);
      },
      onFocus: function (c) {
        if (!s.loaded || c.id === s.catId) return;
        clearTimeout(s.catTimer);
        s.catTimer = setTimeout(function () { if (S === s && !s.left) applyCat(c.id, 0); }, 350);
      },
      onSelect: function (c) {
        if (c.id !== s.catId) applyCat(c.id, 0);
        if (s.current.length) Nav.focus(s.grid);
      }
    });
    root.appendChild(el('div.vod-cats.panel', null, [s.list.el]));

    // ---- Grille d'affiches
    s.catEl = el('div.cat.ellipsis');
    s.cntEl = el('div.cnt');
    s.hintEl = el('div.hint', { text: T('vod_hint') });
    s.grid = new UI.VGrid({
      width: GRID_W, height: 870, cols: COLS, cellW: CELL_W, cellH: CELL_H, items: [],
      render: function (item, i, st) {
        var p = UI.poster(item, st, App.isFav(item));
        p.style.marginLeft = Math.max(0, Math.floor((CELL_W - POSTER_W) / 2)) + 'px';
        // Barre dorée sous l'affiche : où on en est
        var f = progressOf(item), img = p.querySelector('.img');
        if (f > 0 && img) img.appendChild(el('div.vod-prog', null, [el('div', { style: { width: Math.round(f * 100) + '%' } })]));
        return p;
      },
      empty: function () {
        return s.loaded ? UI.message(T(s.catId === FAV ? 'vod_fav_empty' : s.catId === CONT ? 'vod_continue_empty' : 'vod_empty')) : el('div');
      },
      onFocus: function () { updateBar(); save(); },
      onSelect: function (item) {
        save();
        // « Poursuivre la lecture » : reprise directe là où on s'était arrêté
        if (s.catId === CONT) resume(item);
        else App.go('sheet', { item: item });
      },
      onLong: onLong
    });
    s.msg = el('div.vod-msg', null, [window.LPLoader(T(kind === 'movie' ? 'vod_loading_movies' : 'vod_loading_series'), kind === 'movie' ? 'movie' : 'series')]);
    root.appendChild(el('div.vod-main', null, [
      el('div.vod-bar', null, [s.catEl, s.cntEl, s.hintEl]),
      s.grid.el,
      s.msg
    ]));

    // ---- Données
    if (!App.state.provider) {
      s.msg.innerHTML = '';
      s.msg.appendChild(UI.message(T('vod_no_source')));
      return root;
    }
    App.catalog(kind).then(function (data) {
      if (S !== s || s.left) return;
      buildData(data, kind);
      s.loaded = true;
      s.msg.classList.add('hidden');
      var catId = restore.cat;
      var ci = -1;
      for (var i = 0; i < s.cats.length; i++) if (s.cats[i].id === catId) { ci = i; break; }
      if (ci < 0) { catId = ALL; for (var k = 0; k < s.cats.length; k++) if (s.cats[k].id === ALL) ci = k; }
      s.list.setItems(s.cats);
      s.list.setIndex(ci);
      applyCat(catId, restore.index || 0);
      Nav.focus(s.current.length ? s.grid : s.list);
    }, function (e) {
      if (S !== s || s.left) return;
      s.msg.innerHTML = '';
      var m = UI.message(Net.friendly(e));
      m.style.color = 'var(--danger)';
      s.msg.appendChild(m);
    });

    return root;
  }

  App.register('vod', {
    render: render,
    firstFocus: function () { return S ? S.list : null; },
    saveState: function () {
      if (!S || !S.loaded) return null;
      save();
      return { cat: S.catId, index: S.grid.index };
    },
    // Retour depuis les affiches : on revient d'abord au groupe choisi (sans remonter la grille)
    key: function (k) {
      if (k === 'back' && S && S.loaded && Nav.current === S.grid) { Nav.focus(S.list); return true; }
      return false;
    },
    leave: function () {
      if (!S) return;
      save();
      clearTimeout(S.catTimer);
      S.left = true;
    }
  });
})();

;
/* Life Player · fiche d'un film ou d'une série (façon appli de streaming).
   Fond flou, affiche, titre, infos, résumé, boutons ; pour les séries : saisons + épisodes. */
(function () {
  'use strict';
  var el = U.el;
  var LAST_KEY = 'last_episode';   // même clé que playback.js : { 'series:id': idÉpisode }

  I18N.add({
    fr: {
      sh_play: 'Lecture',
      sh_play_ep: 'Lecture {ep}',
      sh_continue: 'Reprendre {ep}',
      sh_fav: 'Ajouter aux favoris', sh_fav_on: 'Retirer des favoris', sh_director_l: 'Réalisation', sh_cast_l: 'Avec', sh_same: 'Dans la même catégorie',
      sh_age_all: 'Tous publics', sh_aud_l: 'Public visé', sh_aud_all: 'tous publics', sh_aud_min: '{n} ans et plus',
      sh_w_violence: 'violence', sh_w_fear: 'peur', sh_w_sex: 'sexe', sh_w_nudity: 'nudité', sh_w_language: 'langage grossier',
      sh_w_drugs: 'drogues ou alcool', sh_w_discrimination: 'discrimination', sh_w_themes: 'thèmes sensibles',
      sh_seasons1: '1 saison', sh_seasonsN: '{n} saisons',
      sh_season: 'Saison {n}',
      sh_episode: 'Épisode {n}',
      sh_episodes: '{n} épisodes',
      sh_no_episodes: 'Aucun épisode disponible pour cette série.',
      sh_no_plot: 'Aucun résumé disponible.',
      sh_director: 'Réalisation : {v}',
      sh_cast: 'Avec : {v}',
      sh_min: '{n} min',
      sh_hm: '{h} h {m} min',
      sh_no_url: 'Lien de lecture indisponible.',
      sh_last_seen: 'Dernier vu',
      sh_error: 'Impossible de charger la fiche : {e}'
    },
    en: {
      sh_play: 'Play',
      sh_play_ep: 'Play {ep}',
      sh_continue: 'Resume {ep}',
      sh_fav: 'Add to favorites', sh_fav_on: 'Remove from favorites', sh_director_l: 'Director', sh_cast_l: 'Cast', sh_same: 'In the same category',
      sh_age_all: 'All ages', sh_aud_l: 'Audience', sh_aud_all: 'all ages', sh_aud_min: '{n} and over',
      sh_w_violence: 'violence', sh_w_fear: 'fear', sh_w_sex: 'sex', sh_w_nudity: 'nudity', sh_w_language: 'coarse language',
      sh_w_drugs: 'drugs or alcohol', sh_w_discrimination: 'discrimination', sh_w_themes: 'sensitive themes',
      sh_seasons1: '1 season', sh_seasonsN: '{n} seasons',
      sh_season: 'Season {n}',
      sh_episode: 'Episode {n}',
      sh_episodes: '{n} episodes',
      sh_no_episodes: 'No episode available for this series.',
      sh_no_plot: 'No synopsis available.',
      sh_director: 'Director: {v}',
      sh_cast: 'Cast: {v}',
      sh_min: '{n} min',
      sh_hm: '{h} h {m}',
      sh_no_url: 'Playback link unavailable.',
      sh_last_seen: 'Last watched',
      sh_error: 'Could not load the details: {e}'
    }
  });

  function injectCss() {
    if (document.getElementById('css-sheet')) return;
    var s = document.createElement('style');
    s.id = 'css-sheet';
    s.textContent = [
      '.sh { position:absolute; inset:0; background:var(--bg); overflow:hidden; }',
      '.sh-bg { position:absolute; left:-60px; top:-60px; right:-60px; bottom:-60px; background:#000 center/cover no-repeat; filter:blur(26px) brightness(.45); }',
      '.sh-shade { position:absolute; inset:0; background:linear-gradient(90deg, rgba(11,6,18,.96) 0%, rgba(11,6,18,.78) 45%, rgba(11,6,18,.45) 100%); }',
      '.sh-shade2 { position:absolute; inset:0; background:linear-gradient(0deg, rgba(11,6,18,.95) 0%, transparent 55%); }',
      '.sh-poster { position:absolute; left:90px; top:110px; width:360px; height:540px; border-radius:18px; background:#0b0e14 center/cover no-repeat;',
      '  border:2px solid rgba(139,92,199,.6); box-shadow:0 24px 60px rgba(0,0,0,.75); display:flex; align-items:center; justify-content:center; color:var(--muted); font-size:80px; font-weight:800; }',
      '.sh-info { position:absolute; left:520px; right:90px; top:110px; }',
      '.sh-title { font-size:64px; font-weight:800; color:var(--accent); line-height:1.12; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow:hidden; text-shadow:0 3px 12px rgba(0,0,0,.6); }',
      '.sh-chips { margin-top:22px; display:flex; flex-wrap:wrap; gap:14px; min-height:40px; }',
      '.sh-chips .chip { background:rgba(74,31,115,.85); }',
      '.sh-chips .chip.hl { background:var(--accent); }',
      '.sh-chips .chip.age { color:#fff; font-weight:800; box-shadow:inset 0 0 0 2px rgba(255,255,255,.4); }',
      '.sh-chips .chip.a0 { background:#2e7d32; } .sh-chips .chip.a10 { background:#9e7a10; } .sh-chips .chip.a12 { background:#d96f12; }',
      '.sh-chips .chip.a16 { background:#c4441a; } .sh-chips .chip.a18 { background:#b71c1c; }',
      '.sh-plot { margin-top:26px; font-size:28px; line-height:1.45; max-width:1250px; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:6; overflow:hidden; max-height:244px; }',
      '.sh-meta { margin-top:14px; font-size:24px; color:var(--muted); max-width:1250px; }',
      '.sh-btns { margin-top:36px; display:flex; gap:24px; flex-shrink:0; }',
      '.sh-btns .btn { flex-shrink:0; }',
      '.sh-meta { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }',
      /* séries : partie haute plus compacte pour laisser la place aux épisodes */
      '.sh.series .sh-poster { left:90px; top:56px; width:260px; height:390px; font-size:60px; }',
      '.sh.series .sh-info { left:400px; top:56px; }',
      '.sh.series .sh-title { font-size:54px; -webkit-line-clamp:1; }',
      /* titre long : sur deux lignes, plus petit, résumé raccourci (rien n'est coupé) */
      '.sh.long .sh-title { font-size:50px; }',
      '.sh.series.long .sh-title { font-size:44px; line-height:1.15; -webkit-line-clamp:2; }',
      '.sh.series.long .sh-plot { -webkit-line-clamp:2; max-height:76px; }',
      '.sh.series .sh-chips { margin-top:16px; flex-wrap:nowrap; overflow:hidden; height:40px; }',
      '.sh.series .sh-plot { margin-top:18px; font-size:26px; -webkit-line-clamp:3; max-height:114px; }',
      '.sh.series .sh-meta { margin-top:8px; font-size:22px; }',
      '.sh.series .sh-btns { margin-top:24px; }',
      '.sh-seasons { position:absolute; left:76px; top:500px; }',
      '.sh-seasons .tab { position:absolute; justify-content:center; width:220px; padding:14px 10px; }',
      '.sh-eps { position:absolute; left:76px; top:604px; }',
      '.sh-eps-msg { position:absolute; left:90px; right:90px; top:640px; height:300px; }',
      '.sh-ep { width:384px; border-radius:16px; background:rgba(26,16,41,.92); border:4px solid transparent; overflow:hidden; transition:transform .12s; }',
      '.sh-ep.focused { border-color:var(--accent); background:var(--focus-bg); transform:scale(1.05); }',
      '.sh-ep-img { width:376px; height:212px; background:#0b0e14 center/cover no-repeat; display:flex; align-items:center; justify-content:center; color:var(--muted); font-size:56px; font-weight:800; position:relative; }',
      '.sh-ep-img .last { position:absolute; left:10px; top:10px; background:var(--accent); color:var(--on-accent); border-radius:8px; padding:2px 10px; font-size:20px; font-weight:700; }',
      '.sh-ep-img .dur { position:absolute; right:10px; bottom:10px; background:rgba(0,0,0,.75); border-radius:8px; padding:2px 10px; font-size:20px; color:#fff; }',
      '.sh-ep-t { padding:12px 14px 4px; font-size:24px; font-weight:700; }',
      '.sh-ep.focused .sh-ep-t { color:var(--accent); }',
      '.sh-ep-p { padding:0 14px 12px; font-size:19px; line-height:1.35; color:var(--muted); height:62px; overflow:hidden; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; }',
      /* ---- Mise en page Android : en-tête, affiche à gauche, puces, Réalisation / Avec, résumé, boutons, même catégorie ---- */
      '.sh .header { position:relative; z-index:3; }',
      '.sh-bg { filter:blur(6px) brightness(.5); }',
      '.sh-shade { background:linear-gradient(90deg, rgba(11,6,18,.97) 0%, rgba(11,6,18,.85) 35%, rgba(11,6,18,.35) 75%, rgba(11,6,18,.25) 100%); }',
      '.sh-poster { left:57px; top:126px; width:348px; height:522px; border:3px solid rgba(226,184,90,.55); border-radius:16px; }',
      '.sh-pfav { position:absolute; right:12px; top:12px; width:52px; height:52px; border-radius:10px; background:rgba(20,14,26,.85); color:#fff; font-size:30px; display:flex; align-items:center; justify-content:center; line-height:1; }',
      '.sh-pfav.on { color:var(--accent); }',
      '.sh-info { left:457px; right:60px; top:130px; }',
      '.sh-title { font-size:62px; -webkit-line-clamp:1; white-space:nowrap; text-overflow:ellipsis; display:block; }',
      '.sh-chips { margin-top:22px; gap:16px; flex-wrap:nowrap; overflow:hidden; }',
      '.sh-chips .chip { font-size:30px; font-weight:700; padding:10px 22px; border-radius:12px; background:rgba(74,31,115,.92); white-space:nowrap; }',
      '.sh-chips .chip.hl { background:linear-gradient(180deg,#f8e7b0,#e2b85a 50%,#b07a22); color:#1a0b2e; }',
      '.sh-meta { margin-top:22px; font-size:30px; color:#fff; }',
      '.sh-meta .k { color:var(--accent); font-weight:700; margin-right:18px; }',
      '.sh-plot { margin-top:24px; font-size:31px; line-height:1.45; -webkit-line-clamp:2; max-height:92px; color:#f4f1f6; max-width:1400px; }',
      '.sh-btns { margin-top:30px; gap:22px; }',
      '.sh-btns .btn { padding:22px 44px; font-size:34px; border-radius:18px; }',
      '.sh-btns .btn.primary .ic, .sh-btns .btn.focused:first-child .ic { width:52px; height:52px; border-radius:50%; background:#2a1a40; color:#e2b85a; display:inline-flex; align-items:center; justify-content:center; font-size:24px; padding-left:4px; }',
      '.sh-btns .btn .ic { color:var(--accent); }',
      '.sh-same { position:absolute; left:41px; top:676px; }',
      '.sh-same-t { margin-left:16px; font-size:32px; font-weight:800; color:var(--accent); }',
      '.sh-mini { position:relative; width:192px; height:285px; border-radius:14px; background:#0b0e14 center/cover no-repeat; border:3px solid rgba(217,211,226,.25); box-shadow:0 10px 24px rgba(0,0,0,.6); transition:transform .12s; }',
      '.sh-mini.focused { border-color:var(--accent); transform:scale(1.06); box-shadow:0 0 26px rgba(226,184,90,.4); }',
      '.sh-mini .rating { position:absolute; left:10px; top:10px; padding:4px 12px; border-radius:10px; background:rgba(20,14,26,.85); font-size:24px; font-weight:800; color:#fff; }',
      '.sh-mini .fav { position:absolute; right:10px; top:10px; width:46px; height:46px; border-radius:10px; background:rgba(20,14,26,.85); color:#fff; font-size:26px; display:flex; align-items:center; justify-content:center; }',
      '.sh-mini .fav.on { color:var(--accent); }',
      '.sh-mini .lang { position:absolute; left:10px; bottom:10px; padding:4px 10px; border-radius:10px; background:rgba(26,11,46,.92); border:2px solid rgba(226,184,90,.7); font-size:22px; font-weight:800; }',
      /* séries */
      '.sh.series .sh-poster { left:57px; top:123px; width:275px; height:405px; }',
      '.sh.series .sh-info { left:380px; top:126px; }',
      '.sh.series .sh-title { font-size:56px; }',
      '.sh.series .sh-chips { margin-top:16px; height:auto; }',
      '.sh.series .sh-meta { margin-top:16px; font-size:28px; }',
      '.sh.series .sh-plot { margin-top:16px; font-size:29px; -webkit-line-clamp:2; max-height:86px; }',
      '.sh.series .sh-btns { margin-top:22px; }',
      '.sh-seasons { left:43px; top:545px; }',
      '.sh-seasons .tab { width:200px; padding:14px 10px; font-size:32px; border-radius:16px; background:#4a1f73; border-color:#4a1f73; }',
      '.sh-eps { left:43px; top:660px; }',
      '.sh-ep { width:393px; background:rgba(26,16,41,.92); border:3px solid transparent; }',
      '.sh-ep-img { width:100%; height:220px; }',
      '.sh-ep-img .epn { position:absolute; left:12px; top:12px; padding:4px 12px; border-radius:8px; background:linear-gradient(180deg,#f8e7b0,#e2b85a 50%,#b07a22); color:#1a0b2e; font-size:26px; font-weight:800; padding:6px 14px; border-radius:10px; }',
      '.sh-ep-img .dur { font-size:24px; padding:8px 14px; border-radius:10px; background:rgba(20,14,26,.85); }',
      '.sh-ep-t { padding:16px 16px 14px; font-size:26px; line-height:1.4; height:104px; overflow:hidden; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; }',
      /* tailles exactes d'Android (x2) : titre, réalisation/acteurs, résumé, « Dans la même catégorie » */
      '.sh-title { font-size:56px; }',
      '.sh-meta { font-size:26px; }',
      '.sh-plot { font-size:30px; line-height:44px; max-height:88px; }',
      '.sh-same-t { font-size:30px; }',
      '.sh.series .sh-title { font-size:48px; }',
      '.sh.series .sh-meta { font-size:26px; }',
      '.sh.series .sh-plot { font-size:28px; line-height:42px; max-height:84px; }'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* ------------------------------------------------------------------ Rangée horizontale virtuelle
     Zone de navigation : gauche / droite à l'intérieur, haut / bas rendus à Nav. */
  function HRow(o) {
    var root = el('div.hrow', { style: { position: 'relative', overflow: 'hidden', width: o.width + 'px', height: o.height + 'px' } });
    var items = [], index = 0, left = 0, focused = false;
    var step = o.itemW + o.gap, pad = o.pad || 0, inner = o.width - pad * 2;
    this.el = root;

    function draw() {
      var x = index * step;
      if (x < left) left = x;
      if (x + o.itemW > left + inner) left = x + o.itemW - inner;
      left = Math.max(0, left);
      root.innerHTML = '';
      var first = Math.max(0, Math.floor(left / step) - 1), last = Math.min(items.length - 1, Math.ceil((left + inner) / step));
      for (var i = first; i <= last; i++) {
        var c = o.render(items[i], i, { focused: focused && i === index, selected: o.isSelected ? o.isSelected(items[i], i) : false });
        c.style.position = 'absolute';
        c.style.left = (pad + i * step - left) + 'px';
        c.style.top = pad + 'px';
        root.appendChild(c);
      }
    }
    this.setItems = function (list, i) { items = list || []; index = Math.max(0, Math.min(i || 0, items.length - 1)); left = 0; draw(); };
    this.setIndex = function (i) { index = Math.max(0, Math.min(i, items.length - 1)); draw(); };
    this.item = function () { return items[index]; };
    this.redraw = draw;
    Object.defineProperty(this, 'index', { get: function () { return index; } });
    Object.defineProperty(this, 'length', { get: function () { return items.length; } });
    this.rect = function () {
      var r = root.getBoundingClientRect();
      var x = r.left + pad + index * step - left;
      return { left: x, right: x + o.itemW, top: r.top, bottom: r.bottom, width: o.itemW, height: r.height };
    };
    this.focus = function () { focused = true; draw(); if (o.onFocus && items[index]) o.onFocus(items[index], index); };
    this.blur = function () { focused = false; draw(); };
    this.key = function (k) {
      if (!items.length) return false;
      var old = index;
      if (k === 'right') { if (index >= items.length - 1) return false; index++; }
      else if (k === 'left') { if (index <= 0) return false; index--; }
      else if (k === 'enter') { if (o.onSelect) o.onSelect(items[index], index); return true; }
      else if (k === 'long') return true;
      else return false;
      if (old !== index) { draw(); if (o.onFocus) o.onFocus(items[index], index); }
      return true;
    };
    draw();
    Nav.register(this);
  }

  /* ------------------------------------------------------------------ Mise en forme */
  function fmtDur(v) {
    v = String(v || '').trim();
    if (!v || v === '0') return '';
    var mins = null;
    var m = v.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
    if (m) mins = Number(m[1]) * 60 + Number(m[2]);
    else if (/^\d+$/.test(v)) mins = Number(v) > 600 ? Math.round(Number(v) / 60) : Number(v);
    if (mins === null) return v;
    if (!mins) return '';
    if (mins >= 60) return T('sh_hm', { h: Math.floor(mins / 60), m: U.pad(mins % 60) });
    return T('sh_min', { n: mins });
  }

  function year(rel) {
    var m = String(rel || '').match(/(19|20)\d{2}/);
    return m ? m[0] : '';
  }

  function ratingText(r) {
    var n = Number(r);
    // Comme Android : « ★ 7,0 / 10 »
    if (!(n > 0)) return '';
    var s = n.toFixed(1);
    return '★ ' + (I18N.lang === 'fr' ? s.replace('.', ',') : s) + ' / 10';
  }

  function bgUrl(u) { return 'url("' + String(u).replace(/"/g, '%22') + '")'; }

  /** Titre d'épisode lisible : « Série - S01E03 - Titre » → « Titre » */
  function epTitle(ep) {
    var t = String(ep.title || '');
    var m = t.match(/S\d+\s*E\d+\s*[-–:·.]*\s*(.*)$/i);
    if (m) t = m[1];
    t = t.trim();
    return t || T('sh_episode', { n: ep.number });
  }
  function epCode(ep) { return 'S' + ep.season + 'E' + ep.number; }

  function lastEpisodeId(item) {
    var m = U.store.get(LAST_KEY, {}) || {};
    return m[App.favKey(item)] || null;
  }

  /* ------------------------------------------------------------------ Écran */
  var S = null;

  function setPlayLabel() {
    var t = S.playBtn.querySelector('.t');
    if (S.item.kind !== 'series') { t.textContent = T('sh_play'); return; }
    var ep = S.resumeEp || S.eps[0];
    if (!ep) { t.textContent = T('sh_play'); return; }
    t.textContent = T(S.resumeEp ? 'sh_continue' : 'sh_play_ep', { ep: epCode(ep) });
  }

  function setFavLabel() {
    var fav = App.isFav(S.item);
    S.favBtn.querySelector('.ic').textContent = fav ? '♥' : '♡';
    S.favBtn.querySelector('.t').textContent = T(fav ? 'sh_fav_on' : 'sh_fav');
    if (S.posterFav) { S.posterFav.textContent = fav ? '♥' : '♡'; S.posterFav.classList.toggle('on', fav); }
  }

  function playMovie() {
    var it = S.item;
    if (!it.url) { UI.toast(T('sh_no_url')); return; }
    // Dernier film : affiché en fond de la tuile « Films » de l'accueil
    if (window.LPLastVod) LPLastVod.save('movie', it.name, S.backdrop || it.logo);
    App.go('playback', { list: [{ title: U.splitTitle(it.name).title, url: it.url, logo: it.logo, item: it }], index: 0, live: false });
  }

  function playEpisode(ep) {
    var series = S.item, key = App.favKey(series);
    if (!ep || !ep.url) { UI.toast(T('sh_no_url')); return; }
    var list = S.eps.map(function (e) {
      var t = epTitle(e);
      return {
        title: series.name + ' · ' + epCode(e) + (t ? ' · ' + t : ''),
        url: e.url,
        logo: e.image || series.logo,
        item: { id: e.id, name: series.name + ' ' + epCode(e), kind: 'episode', seriesId: key, seriesCat: series.cat, season: e.season, number: e.number, logo: series.logo }
      };
    });
    // Dernière série : affichée en fond de la tuile « Séries » de l'accueil
    if (window.LPLastVod) LPLastVod.save('series', series.name, S.backdrop || series.logo);
    App.go('playback', { list: list, index: Math.max(0, S.eps.indexOf(ep)), live: false });
  }

  function onPlay() {
    if (S.item.kind !== 'series') { playMovie(); return; }
    if (!S.loaded) { UI.toast(T('loading'), 1500); return; }
    var ep = S.resumeEp || S.eps[0];
    if (!ep) { UI.toast(T('sh_no_episodes')); return; }
    playEpisode(ep);
  }

  function epsOfSeason(n) { return S.eps.filter(function (e) { return e.season === n; }); }

  function setSeason(n, epIndex) {
    S.season = n;
    S.seasonEps = epsOfSeason(n);
    S.seasonRow.redraw();
    S.epRow.setItems(S.seasonEps, epIndex || 0);
  }

  function epCard(ep, i, st) {
    // Comme Android : image, pastille dorée « E1 », durée en bas à droite, titre de l'épisode sur deux lignes
    var img = el('div.sh-ep-img', ep.image ? { style: { backgroundImage: bgUrl(ep.image) } } : { style: { backgroundImage: bgUrl(S.item.logo || '') } });
    img.appendChild(el('span.epn', { text: 'E' + ep.number }));
    var d = fmtDur(ep.duration);
    if (d) img.appendChild(el('span.dur', { text: d }));
    if (S.resumeEp === ep) img.appendChild(el('span.last', { text: T('sh_last_seen') }));
    return el('div.sh-ep' + (st.focused ? '.focused' : ''), null, [
      img,
      el('div.sh-ep-t', { text: String(ep.title || '').trim() || T('sh_episode', { n: ep.number }) })
    ]);
  }

  function seasonTab(n, i, st) {
    return el('div.tab' + (n === S.season ? '.selected' : '') + (st.focused ? '.focused' : ''), null, [
      el('span', { text: T('sh_season', { n: n }) })
    ]);
  }

  /** Âge conseillé → âge minimum en années (0 = tous publics), null si inconnu (même règle qu'Android). */
  function ageYears(raw) {
    var s = String(raw == null ? '' : raw).trim().toUpperCase();
    if (!s || s === 'NULL' || s === '0' || s === 'N/A' || s === 'NR' || s === 'NOT RATED') return null;
    var k = s.replace(/[\s-]/g, '');
    if (/^(G|U|TP|TOUSPUBLICS|ALL|TVY|TVG|TVY7|AL|FSK0)$/.test(k)) return 0;
    if (k === 'PG' || k === 'TVPG') return 10;
    if (k === 'PG13') return 13;
    if (k === 'TV14') return 14;
    if (k === 'R') return 17;
    if (/^(NC17|TVMA|X|XXX)$/.test(k)) return 18;
    if (s.indexOf('TOUS') >= 0 || s.indexOf('ALL AGES') >= 0) return 0;
    var m = s.match(/(\d{1,2})/);
    var n = m ? +m[1] : NaN;
    return n >= 0 && n <= 21 ? n : null;
  }
  function ageChip(min) {
    var cls = min <= 0 ? 'a0' : min < 12 ? 'a10' : min < 16 ? 'a12' : min < 18 ? 'a16' : 'a18';
    var c = UI.chip(min <= 0 ? T('sh_age_all') : min + '+');
    c.className += ' age ' + cls;
    return c;
  }

  // Public visé retrouvé sur Wikidata (gratuit, sans clé) par numéro TMDB : âge (France CNC, puis FSK, puis MPAA)
  // et avertissements de contenu (descripteurs des classifications) ramenés à 8 familles. Jamais chez le fournisseur IPTV.
  var AGE_CACHE = {}, AGE_KEYS = [];
  var WARN_ORDER = ['violence', 'fear', 'sex', 'nudity', 'language', 'drugs', 'discrimination', 'themes'];
  function warnFamily(label) {
    var s = String(label || '').toLowerCase();
    if (/discrimination|racism/.test(s)) return 'discrimination';
    if (/nudity|nudit|nudez|desnudo/.test(s)) return 'nudity';
    if (/sex/.test(s)) return 'sex';
    if (/drug|drog|alcohol|alcool|smoking|tobacco|tabac/.test(s)) return 'drugs';
    if (/language|profanity|langage|linguagem|lenguaje/.test(s)) return 'language';
    if (/fear|horror|horreur|frightening|corpse|scary|peur|medo|miedo/.test(s)) return 'fear';
    if (/viol[eêé]n|murder|aggression|gore|meurtre/.test(s)) return 'violence';
    if (/sensitive|suicide|self-harm/.test(s)) return 'themes';
    return null;
  }
  // Âge officiel chez TMDB (via le relais de lifeplayertv.com, la clé reste sur le serveur) : France d'abord, puis pays voisins.
  // null si TMDB ne répond pas ou n'a rien.
  var TMDB_ORDER = ['FR', 'BE', 'CH', 'DE', 'NL', 'GB', 'US', 'CA', 'ES', 'IT', 'BR'];
  function tmdbAudience(tmdb, series) {
    return Net.json('https://lifeplayertv.com/tv/tmdb/' + (series ? 'tv/' : 'movie/') + tmdb, { direct: true, timeout: 8000 }).then(function (r) {
      var by = {}, fam = {};
      ((r && r.results) || []).forEach(function (c) {
        var list = series ? [{ certification: c.rating, descriptors: c.descriptors }] : (c.release_dates || []);
        list.forEach(function (x) {
          var cert = String(x.certification || '').trim();
          var n = cert === '0' ? 0 : ageYears(cert);   // FSK « 0 » = tous publics chez TMDB
          if (n != null && !(c.iso_3166_1 in by)) by[c.iso_3166_1] = n;
          (x.descriptors || []).forEach(function (d) { var f = warnFamily(d); if (f) fam[f] = true; });
        });
      });
      var age = null;
      TMDB_ORDER.some(function (cc) { if (by[cc] != null) { age = by[cc]; return true; } return false; });
      if (age == null) Object.keys(by).some(function (cc) { age = by[cc]; return true; });
      return { age: age, fam: fam };
    }, function () { return null; });
  }

  // Wikidata : âges (France, Allemagne, États-Unis, puis Pays-Bas, Brésil, Russie) et avertissements de contenu.
  function wikidataAudience(tmdb, series) {
    var q = 'SELECT ?p ?l ?d WHERE { ?f wdt:' + (series ? 'P4983' : 'P4947') + ' "' + tmdb + '" . ' +
      '{ VALUES ?p { wdt:P2758 wdt:P1981 wdt:P1657 wdt:P2684 wdt:P3216 wdt:P2637 } ?f ?p ?r . ?r rdfs:label ?l . FILTER(lang(?l) = "fr" || lang(?l) = "en") } UNION ' +
      '{ VALUES ?ps { p:P2684 p:P3216 p:P3156 p:P3650 p:P1657 p:P2758 p:P1981 } ?f ?ps ?st . ?st pq:P7367 ?dv . ?dv rdfs:label ?d . FILTER(lang(?d) = "en") } } LIMIT 80';
    // Wikidata bloque l'identité « SMART-TV » des télés (erreur 429 « robot ») : on passe par le relais de lifeplayertv.com,
    // et seulement s'il ne répond pas, directement chez Wikidata avec l'en-tête Api-User-Agent.
    var qs = '?format=json&query=' + encodeURIComponent(q);
    return Net.json('https://lifeplayertv.com/tv/wd' + qs, { direct: true, timeout: 9000 }).then(null, function () {
      return Net.json('https://query.wikidata.org/sparql' + qs, { direct: true, timeout: 8000, headers: { 'Api-User-Agent': 'LifePlayer TV (https://lifeplayertv.com)' } });
    }).then(function (r) {
      var rows = (r && r.results && r.results.bindings) || [], by = {}, fam = {};
      rows.forEach(function (b) {
        var f = b.d && warnFamily(b.d.value);
        if (f) fam[f] = true;
        var p = String(b.p && b.p.value || '').split('/').pop(), l = b.l || {};
        if (!p || !l.value) return;
        (by[p] = by[p] || [])[l['xml:lang'] === 'fr' ? 'unshift' : 'push'](l.value);
      });
      var ages = [];
      ['P2758', 'P1981', 'P1657', 'P2684', 'P3216', 'P2637'].forEach(function (p) {
        (by[p] || []).some(function (v) { var n = ageYears(v); if (n != null) { ages.push(n); return true; } return false; });
      });
      return { ages: ages, fam: fam };
    }, function () { return null; });
  }

  /** Public visé : âge de TMDB (sinon Wikidata) + avertissements des deux. Échec réseau des deux = rien de gardé. */
  function lookupAge(tmdb, series) {
    var key = (series ? 's' : 'm') + tmdb;
    if (key in AGE_CACHE) return Promise.resolve(AGE_CACHE[key]);
    return Promise.all([tmdbAudience(tmdb, series), wikidataAudience(tmdb, series)]).then(function (two) {
      var t = two[0], w = two[1];
      if (!t && !w) throw new Error('audience');
      var ages = (t && t.age != null ? [t.age] : []).concat(w ? w.ages : []);
      var fam = {};
      [t, w].forEach(function (x) { if (x) Object.keys(x.fam).forEach(function (k) { fam[k] = true; }); });
      var warn = WARN_ORDER.filter(function (k) { return fam[k]; });
      var out = ages.length ? ages[0] : -1;
      // « Tous publics » et des avertissements (violence…) se contredisent : on prend l'âge le plus strict trouvé
      if (out === 0 && warn.length) out = Math.max.apply(null, ages);
      var res = { years: out, warn: out === 0 ? [] : warn };
      AGE_CACHE[key] = res; AGE_KEYS.push(key);
      if (AGE_KEYS.length > 300) delete AGE_CACHE[AGE_KEYS.shift()];
      return res;
    });
  }

  /** Ajoute à la fiche l'âge et les avertissements trouvés sur Wikidata. L'âge du fournisseur reste, sauf s'il manque
      ou s'il dit « tous publics » alors que Wikidata signale des avertissements. Jamais « tous publics » + avertissements. */
  function mergeAudience(d, res) {
    var pa = ageYears(d.age);
    if (res.years >= 0 && (pa == null || (pa === 0 && res.years > 0 && res.warn.length))) d.age = res.years === 0 ? 'TP' : String(res.years);
    d.warnings = ageYears(d.age) === 0 ? [] : res.warn;
    d.audDone = true;
  }

  // Public visé d'un film ou d'une série, pour le bandeau du début de lecture (playback.js) : { age, warn }
  function audienceOf(item) {
    return App.details(item).then(function (d) {
      d = d || {};
      var ag = ageYears(d.age);
      if (d.audDone || !/^\d+$/.test(String(d.tmdb || '')) || !(+d.tmdb > 0)) return { age: ag, warn: d.warnings || [] };
      return lookupAge(d.tmdb, item.kind === 'series').then(function (res) {
        mergeAudience(d, res); ag = ageYears(d.age);
        return { age: ag, warn: d.warnings };
      }, function () { return { age: ag, warn: d.warnings || [] }; });
    });
  }
  // Âge conseillé seul, par numéro TMDB (affiches de la Recherche) : années (0 = tous publics) ou null
  function ageByTmdb(tmdb, series) {
    return lookupAge(tmdb, series).then(function (res) { return res.years >= 0 ? res.years : null; }, function () { return null; });
  }
  window.LPAudience = { of: audienceOf, byTmdb: ageByTmdb };

  function fillDetails(d) {
    var it = S.item;
    var back = d.backdrop || it.logo;
    S.backdrop = d.backdrop || null;
    if (back) S.bg.style.backgroundImage = bgUrl(back);

    S.chips.innerHTML = '';
    var r = ratingText(d.rating || it.rating);
    if (r) S.chips.appendChild(UI.chip(r, true));
    var ag = ageYears(d.age);
    if (ag != null) S.chips.appendChild(ageChip(ag));
    var y = year(d.release);
    if (y) S.chips.appendChild(UI.chip(y));
    var du = fmtDur(d.duration);
    if (du && it.kind !== 'series') S.chips.appendChild(UI.chip(du));
    if (it.kind === 'series' && S.eps.length) {
      var ns = [];
      S.eps.forEach(function (e) { if (ns.indexOf(e.season) < 0) ns.push(e.season); });
      S.chips.appendChild(UI.chip((ns.length > 1 ? T('sh_seasonsN', { n: ns.length }) : T('sh_seasons1')) + ' · ' + T('sh_episodes', { n: S.eps.length })));
    }
    var genres = String(d.genre || '').split(/\s*[,\/|]\s*/).filter(function (g) { return g; }).slice(0, 3);
    if (genres.length) S.chips.appendChild(UI.chip(genres.join(', ')));

    S.plot.textContent = d.plot || T('sh_no_plot');
    S.plot.classList.toggle('muted', !d.plot);
    S.meta.innerHTML = '';
    function metaLine(k, v) { return el('div.sh-meta.ellipsis', null, [el('span.k', { text: T(k) }), el('span', { text: v })]); }
    // « Public visé » façon Netflix : âge puis avertissements (violence, langage grossier…)
    var aud = el('div');
    S.meta.appendChild(aud);
    function showAudience() {
      var a = ageYears(d.age), parts = [];
      if (a != null) parts.push(a <= 0 ? T('sh_aud_all') : T('sh_aud_min', { n: a }));
      var w = (d.warnings || []).map(function (k) { return T('sh_w_' + k); }).join(', ');
      if (w) parts.push(w);
      aud.innerHTML = '';
      if (parts.length) aud.appendChild(metaLine('sh_aud_l', parts.join('  ·  ')));
    }
    showAudience();
    if (!d.audDone && /^\d+$/.test(String(d.tmdb || '')) && +d.tmdb > 0) {
      var s0 = S, chips = S.chips, hasR = !!r;
      lookupAge(d.tmdb, it.kind === 'series').then(function (res) {
        if (S !== s0 || S.left) return;
        mergeAudience(d, res);   // d.audDone : gardé dans la fiche, affiché directement la prochaine fois
        var na = ageYears(d.age);
        if (na != null && na !== ag) {
          var old = chips.querySelector('.age');
          if (old) old.parentNode.removeChild(old);
          chips.insertBefore(ageChip(na), hasR ? chips.children[1] || null : chips.firstChild);
        }
        showAudience();
      }, function () {});
    }
    if (d.director) S.meta.appendChild(metaLine('sh_director_l', d.director));
    if (d.cast) S.meta.appendChild(metaLine('sh_cast_l', d.cast));
  }  function buildSeries(restore) {
    var seasons = [];
    S.eps.forEach(function (e) { if (seasons.indexOf(e.season) < 0) seasons.push(e.season); });
    seasons.sort(function (a, b) { return a - b; });
    S.seasons = seasons;

    if (!S.eps.length) {
      S.epsMsg.innerHTML = '';
      S.epsMsg.appendChild(UI.message(T('sh_no_episodes')));
      return;
    }
    S.epsMsg.classList.add('hidden');

    // Épisode à reprendre : celui de « Poursuivre la lecture » (passe au suivant une fois vu), sinon le dernier lancé
    var pr = App.history.get(App.favKey(S.item));
    var lastId = (pr && pr.ep) || lastEpisodeId(S.item);
    S.resumeEp = null;
    for (var i = 0; i < S.eps.length; i++) if (S.eps[i].id === lastId) { S.resumeEp = S.eps[i]; break; }

    // Saison et épisode affichés : retour de lecture → dernier épisode vu ; sinon saison sauvegardée ou premier
    var season = seasons[0], epIdx = 0;
    if (restore && restore.season !== undefined && seasons.indexOf(restore.season) >= 0) { season = restore.season; epIdx = restore.epIndex || 0; }
    if (S.resumeEp && (!restore || restore.focus === 'ep')) {
      season = S.resumeEp.season;
      epIdx = epsOfSeason(season).indexOf(S.resumeEp);
    }

    S.seasonRow.setItems(seasons, seasons.indexOf(season));
    setSeason(season, epIdx);
    S.seasonsBox.classList.remove('hidden');
    S.epsBox.classList.remove('hidden');

    if (restore && restore.focus === 'ep') Nav.focus(S.epRow);
    else if (restore && restore.focus === 'season') Nav.focus(S.seasonRow);
  }

  function render(params, entry) {
    injectCss();
    var item = params.item || {};
    var isSeries = item.kind === 'series';
    var restore = entry && entry.restore;
    var s = S = { item: item, eps: [], seasons: [], season: null, seasonEps: [], resumeEp: null, loaded: false, left: false };

    var root = el('div.sh.lp-dark' + (isSeries ? '.series' : ''));
    s.bg = el('div.sh-bg', item.logo ? { style: { backgroundImage: bgUrl(item.logo) } } : null);
    root.appendChild(s.bg);
    root.appendChild(el('div.sh-shade'));
    root.appendChild(el('div.sh-shade2'));
    root.appendChild(UI.header(T(isSeries ? 'vod_series' : 'vod_movies')));

    var posterEl = el('div.sh-poster', item.logo ? { style: { backgroundImage: bgUrl(item.logo) } } : { text: (U.splitTitle(item.name).title || '?').slice(0, 2).toUpperCase() });
    s.posterFav = el('span.sh-pfav', { text: '♡' });
    posterEl.appendChild(s.posterFav);
    root.appendChild(posterEl);

    s.chips = el('div.sh-chips');
    var r0 = ratingText(item.rating);
    if (r0) s.chips.appendChild(UI.chip(r0, true));
    s.plot = el('div.sh-plot.muted', { text: T('loading') });
    s.meta = el('div');
    s.playBtn = UI.button(T('sh_play'), '▶', { primary: true, onSelect: function () { onPlay(); } });
    s.favBtn = UI.button(T('sh_fav'), '♡', {
      onSelect: function () { App.toggleFav(s.item); setFavLabel(); }
    });
    var backBtn = UI.button(T('back'), '←', { onSelect: function () { App.back(); } });
    // Titre propre (sans « NL| ») ; la langue du fournisseur devient une étiquette
    var tt = U.splitTitle(item.name);
    if (tt.title.length > 32) root.classList.add('long');
    root.appendChild(el('div.sh-info', null, [
      el('div.sh-title', { text: tt.title }),
      s.chips, s.meta, s.plot,
      el('div.sh-btns', null, [s.playBtn, s.favBtn, backBtn])
    ]));
    setFavLabel();
    setPlayLabel();

    if (isSeries) {
      s.seasonRow = new HRow({
        width: 1780, height: 96, itemW: 220, gap: 18, pad: 14,
        render: seasonTab,
        onFocus: function (n) { if (n !== s.season) setSeason(n, 0); },
        onSelect: function () { if (s.seasonEps.length) Nav.focus(s.epRow); }
      });
      s.epRow = new HRow({
        width: 1822, height: 420, itemW: 384, gap: 28, pad: 18,
        render: epCard,
        onSelect: function (ep) { playEpisode(ep); }
      });
      s.seasonsBox = el('div.sh-seasons.hidden', null, [s.seasonRow.el]);
      s.epsBox = el('div.sh-eps.hidden', null, [s.epRow.el]);
      s.epsMsg = el('div.sh-eps-msg', null, [UI.message(T('loading'))]);
      root.appendChild(s.seasonsBox);
      root.appendChild(s.epsBox);
      root.appendChild(s.epsMsg);
    } else {
      // Comme Android : « Dans la même catégorie », rangée d'affiches du même groupe
      s.sameRow = new HRow({
        width: 1806, height: 320, itemW: 192, gap: 20, pad: 16,
        render: function (it, i, st) {
          var c = el('div.sh-mini' + (st.focused ? '.focused' : ''), { style: { backgroundImage: it.logo ? bgUrl(it.logo) : 'none' } });
          if (it.rating && Number(it.rating) > 0) c.appendChild(el('span.rating', { text: '★ ' + Math.round(Number(it.rating)) }));
          c.appendChild(el('span.fav' + (App.isFav(it) ? '.on' : ''), { text: App.isFav(it) ? '♥' : '♡' }));
          var tg = U.splitTitle(it.name).tag;
          if (tg) c.appendChild(el('span.lang', { text: tg }));
          return c;
        },
        onSelect: function (it) { App.go('sheet', { item: it }, true); }
      });
      s.sameBox = el('div.sh-same.hidden', null, [el('div.sh-same-t', { text: T('sh_same') }), s.sameRow.el]);
      root.appendChild(s.sameBox);
      App.catalog(item.kind || 'movie').then(function (data) {
        if (S !== s || s.left) return;
        var all = (data && data.items) || [], list = [];   // s'arrête aux 40 premiers au lieu de filtrer tout le catalogue
        for (var i = 0; i < all.length && list.length < 40; i++) if (all[i].cat === item.cat && all[i].id !== item.id) list.push(all[i]);
        if (!list.length) return;
        s.sameRow.setItems(list, 0);
        s.sameBox.classList.remove('hidden');
      }, function () {});
    }

    App.details(item).then(function (d) {
      if (S !== s || s.left) return;
      d = d || {};
      s.details = d;
      s.eps = (d.episodes || []).slice();
      s.loaded = true;
      fillDetails(d);
      if (isSeries) buildSeries(restore);
      setPlayLabel();
      // « Poursuivre la lecture » : reprise directe de l'épisode en cours (une seule fois, pas au retour)
      if (params.autoplay && !restore && !s.autoplayed) { s.autoplayed = true; params.autoplay = false; onPlay(); }
    }, function (e) {
      if (S !== s || s.left) return;
      s.loaded = true;
      s.plot.textContent = T('sh_error', { e: Net.friendly(e) });
      s.plot.style.color = 'var(--danger)';
      if (isSeries) {
        s.epsMsg.innerHTML = '';
        s.epsMsg.appendChild(UI.message(T('sh_no_episodes')));
      }
    });

    return root;
  }

  App.register('sheet', {
    render: render,
    firstFocus: function () { return S ? S.playBtn : null; },
    saveState: function () {
      if (!S) return null;
      var focus = 'btn';
      if (S.epRow && Nav.current === S.epRow) focus = 'ep';
      else if (S.seasonRow && Nav.current === S.seasonRow) focus = 'season';
      return { season: S.season, epIndex: S.epRow ? S.epRow.index : 0, focus: focus };
    },
    key: function (k) {
      if (!S) return false;
      if (k === 'play' || k === 'playpause') { onPlay(); return true; }
      return false;
    },
    leave: function () { if (S) S.left = true; }
  });
})();

;
/* Life Player · lecture plein écran.
   Direct : bandeau façon décodeur (numéro, logo, programme en cours / suivant), zapping, saisie du numéro.
   Films / séries : barre de progression, pause, avance / retour, pistes audio et sous-titres, épisode suivant automatique. */
(function () {
  'use strict';
  var el = U.el;
  var LAST_KEY = 'last_episode';   // même clé que sheet.js : { 'series:id': idÉpisode }
  var HIDE_MS = 5000;

  I18N.add({
    fr: {
      pb_error: 'Lecture impossible',
      pb_retry: 'Réessayer',
      pb_report: 'Signaler', pb_reported: 'Signalé',
      pb_report_sent: '✓ Panne signalée, merci. Elle sera vérifiée.', pb_report_dup: 'Cette panne a déjà été signalée aujourd\'hui.',
      pb_report_many: 'Trop de signalements pour le moment. Réessayez dans une heure.', pb_report_fail: 'Signalement impossible pour le moment (pas de connexion au service).',
      pb_skip_intro: 'OK : Passer l\'intro', pb_upnext_in: 'Épisode suivant dans {n} s', pb_upnext_help: 'OK : regarder maintenant · Retour : annuler',
      pb_err_network: 'Impossible de joindre cette chaîne ou cette vidéo. Vérifiez votre connexion Internet, puis réessayez.',
      pb_err_format: 'Cette télé ne sait pas lire cette vidéo. Essayez une autre version chez votre fournisseur.',
      pb_err_url: 'Cette chaîne ou cette vidéo n\'est plus disponible chez votre fournisseur.',
      pb_err_ended: 'La chaîne s\'est interrompue. Appuyez sur Réessayer ou changez de chaîne.',
      pb_err_other: 'Votre fournisseur ne diffuse pas cette vidéo pour le moment. Réessayez plus tard ou choisissez-en une autre.',
      pb_err_vod_server: 'Cette vidéo n\'est pas disponible : le serveur de votre fournisseur qui la contient ne répond plus. Essayez une autre vidéo et signalez-le à votre fournisseur.',
      pb_live: 'DIRECT',
      pb_now: 'En ce moment',
      pb_next: 'Ensuite',
      pb_no_epg: 'Pas d\'informations sur le programme',
      pb_ends_at: 'Fin à {t}',
      pb_hint: '◀ −10 s   ▶ +30 s   ▼ Audio et sous-titres',
      pb_audio: 'Audio',
      pb_subtitles: 'Sous-titres',
      pb_sub_off: 'Désactivés',
      pb_no_tracks: 'Aucune piste disponible',
      pb_track: 'Piste {n}',
      pb_next_ep: 'Épisode suivant : {t}',
      pb_no_channel: 'Chaîne {n} introuvable',
      pb_next_ep_btn: 'Épisode suivant', pb_hint_channel: 'chaîne', pb_hint_info: 'liste des chaînes', pb_hint_zap: 'zapper',
      pb_chl_title: 'Chaînes', pb_chl_help: '▲▼ parcourir · CH page suivante · OK regarder · Retour fermer', pb_chl_now: 'EN COURS', pb_left: 'reste {n} min',
      pb_days: 'Dimanche|Lundi|Mardi|Mercredi|Jeudi|Vendredi|Samedi', pb_months: 'janv.|févr.|mars|avr.|mai|juin|juil.|août|sept.|oct.|nov.|déc.',
      pb_fav: 'Favori', pb_replay: 'Replay', pb_bitrate: 'Débit {n} Mb/s', pb_restart: 'Recommencer',
      pb_fmt_fit: 'Image entière', pb_fmt_zoom: 'Plein écran', pb_fmt_stretch: 'Étirée', pb_fmt_now: 'Format : {t}', pb_sleep: 'Veille', pb_sleep_end: 'Fin de l\'épisode',
      pb_sleep_now: 'Veille : {t}', pb_sleep_off: 'Veille désactivée', pb_episodes: 'Épisodes', pb_next_btn: 'Suivant',
      pb_ep_of: 'Épisode {i} / {n}', pb_remaining: 'Reste {t}',
      pb_ep_pos: '{i} / {n}',
      pb_err_format_codec: 'Cette télé ne sait pas lire cette vidéo ({c}). Essayez une autre version chez votre fournisseur.',
      pb_err_network_lost: 'La connexion Internet a été coupée et n\'est pas revenue. Vérifiez votre box, puis appuyez sur Réessayer : la vidéo reprendra là où elle s\'était arrêtée.',
      pb_unsupported: 'non pris en charge',
      pb_audio_switch: 'Son {from} non pris en charge par cette télé : passage sur la piste {to}',
      pb_audio_bad: 'Son {codec} non pris en charge par cette télé : la vidéo risque d\'être muette',
      pb_engine2: 'Format refusé par le lecteur principal : essai avec le second lecteur…',
      pb_reconnect: 'Connexion perdue : reconnexion ({n}/{max})…',
      pb_reconnected: 'Connexion rétablie'
    },
    en: {
      pb_error: 'Playback failed',
      pb_retry: 'Retry',
      pb_report: 'Report', pb_reported: 'Reported',
      pb_report_sent: '✓ Problem reported, thank you. It will be checked.', pb_report_dup: 'This problem was already reported today.',
      pb_report_many: 'Too many reports for now. Try again in an hour.', pb_report_fail: 'Cannot report right now (no connection to the service).',
      pb_skip_intro: 'OK: Skip intro', pb_upnext_in: 'Next episode in {n} s', pb_upnext_help: 'OK: watch now · Back: cancel',
      pb_err_network: 'Can\'t reach this channel or video. Check your Internet connection, then try again.',
      pb_err_format: 'This TV can\'t play this video. Try another version from your provider.',
      pb_err_url: 'This channel or video is no longer available from your provider.',
      pb_err_ended: 'The channel stopped. Press Retry or switch channel.',
      pb_err_other: 'Your provider isn\'t streaming this video right now. Try again later or pick another one.',
      pb_err_vod_server: 'This video isn\'t available: your provider\'s server that holds it no longer answers. Try another video and let your provider know.',
      pb_live: 'LIVE',
      pb_now: 'Now',
      pb_next: 'Next',
      pb_no_epg: 'No program information',
      pb_ends_at: 'Ends at {t}',
      pb_hint: '◀ −10 s   ▶ +30 s   ▼ Audio and subtitles',
      pb_audio: 'Audio',
      pb_subtitles: 'Subtitles',
      pb_sub_off: 'Off',
      pb_no_tracks: 'No track available',
      pb_track: 'Track {n}',
      pb_next_ep: 'Next episode: {t}',
      pb_no_channel: 'Channel {n} not found',
      pb_next_ep_btn: 'Next episode', pb_hint_channel: 'channel', pb_hint_info: 'channel list', pb_hint_zap: 'zap',
      pb_chl_title: 'Channels', pb_chl_help: '▲▼ browse · CH next page · OK watch · Back close', pb_chl_now: 'NOW', pb_left: '{n} min left',
      pb_days: 'Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday', pb_months: 'Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec',
      pb_fav: 'Favorite', pb_replay: 'Catch-up', pb_bitrate: 'Bitrate {n} Mb/s', pb_restart: 'Restart',
      pb_fmt_fit: 'Fit', pb_fmt_zoom: 'Fill screen', pb_fmt_stretch: 'Stretched', pb_fmt_now: 'Format: {t}', pb_sleep: 'Sleep', pb_sleep_end: 'End of episode',
      pb_sleep_now: 'Sleep: {t}', pb_sleep_off: 'Sleep timer off', pb_episodes: 'Episodes', pb_next_btn: 'Next',
      pb_ep_of: 'Episode {i} / {n}', pb_remaining: '{t} left',
      pb_ep_pos: '{i} / {n}',
      pb_err_format_codec: 'This TV can\'t play this video ({c}). Try another version from your provider.',
      pb_err_network_lost: 'The Internet connection dropped and didn\'t come back. Check your router, then press Retry: the video will resume where it stopped.',
      pb_unsupported: 'not supported',
      pb_audio_switch: '{from} audio is not supported by this TV: switching to the {to} track',
      pb_audio_bad: '{codec} audio is not supported by this TV: the video may have no sound',
      pb_engine2: 'Format refused by the main player: trying the second player…',
      pb_reconnect: 'Connection lost: reconnecting ({n}/{max})…',
      pb_reconnected: 'Connection restored'
    }
  });

  /* ------------------------------------------------------------------ Langues des pistes */
  var LANGS = {
    fr: ['Français', 'French'], en: ['Anglais', 'English'], ar: ['Arabe', 'Arabic'], es: ['Espagnol', 'Spanish'],
    de: ['Allemand', 'German'], it: ['Italien', 'Italian'], pt: ['Portugais', 'Portuguese'], nl: ['Néerlandais', 'Dutch'],
    tr: ['Turc', 'Turkish'], ru: ['Russe', 'Russian'], pl: ['Polonais', 'Polish'], ja: ['Japonais', 'Japanese'],
    zh: ['Chinois', 'Chinese'], ko: ['Coréen', 'Korean'], hi: ['Hindi', 'Hindi'], el: ['Grec', 'Greek'],
    sv: ['Suédois', 'Swedish'], da: ['Danois', 'Danish'], no: ['Norvégien', 'Norwegian'], fi: ['Finnois', 'Finnish'],
    ro: ['Roumain', 'Romanian'], he: ['Hébreu', 'Hebrew'], fa: ['Persan', 'Persian'], ur: ['Ourdou', 'Urdu'],
    hu: ['Hongrois', 'Hungarian'], cs: ['Tchèque', 'Czech'], uk: ['Ukrainien', 'Ukrainian'], bg: ['Bulgare', 'Bulgarian'],
    hr: ['Croate', 'Croatian'], sr: ['Serbe', 'Serbian'], sq: ['Albanais', 'Albanian'], ku: ['Kurde', 'Kurdish'],
    th: ['Thaï', 'Thai'], vi: ['Vietnamien', 'Vietnamese'], id: ['Indonésien', 'Indonesian'], ms: ['Malais', 'Malay'],
    ta: ['Tamoul', 'Tamil'], bn: ['Bengali', 'Bengali'], pa: ['Pendjabi', 'Punjabi'], ber: ['Berbère', 'Berber']
  };
  var ALIASES = {
    fra: 'fr', fre: 'fr', eng: 'en', ara: 'ar', spa: 'es', deu: 'de', ger: 'de', ita: 'it', por: 'pt', nld: 'nl', dut: 'nl',
    tur: 'tr', rus: 'ru', pol: 'pl', jpn: 'ja', zho: 'zh', chi: 'zh', kor: 'ko', hin: 'hi', ell: 'el', gre: 'el', swe: 'sv',
    dan: 'da', nor: 'no', nob: 'no', nno: 'no', fin: 'fi', ron: 'ro', rum: 'ro', heb: 'he', fas: 'fa', per: 'fa', urd: 'ur',
    hun: 'hu', ces: 'cs', cze: 'cs', ukr: 'uk', bul: 'bg', hrv: 'hr', srp: 'sr', sqi: 'sq', alb: 'sq', kur: 'ku', tha: 'th',
    vie: 'vi', ind: 'id', msa: 'ms', may: 'ms', tam: 'ta', ben: 'bn', pan: 'pa', kab: 'ber', tzm: 'ber'
  };

  function langName(code, n) {
    var raw = String(code || '').trim();
    var c = raw.toLowerCase().split(/[-_]/)[0];
    if (ALIASES[c]) c = ALIASES[c];
    var l = LANGS[c];
    if (l) return l[I18N.lang === 'en' ? 1 : 0];
    if (raw && raw.length > 3 && raw.toLowerCase() !== 'und') return raw.charAt(0).toUpperCase() + raw.slice(1);
    return T('pb_track', { n: n }) + (raw && c !== 'und' ? ' (' + raw + ')' : '');
  }

  /* ------------------------------------------------------------------ Styles */
  function injectCss() {
    if (document.getElementById('css-playback')) return;
    var s = document.createElement('style');
    s.id = 'css-playback';
    s.textContent = [
      '.pb { position:absolute; inset:0; background:transparent; overflow:hidden; }',
      '.pb .osd, .pb .osd-top { transition:opacity .25s; }',
      '.pb .off { opacity:0; }',
      '.pb-spin { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); display:flex; flex-direction:column; align-items:center; gap:22px; }',
      '.pb-spin .ring { width:110px; height:110px; border-radius:50%; border:10px solid rgba(226,184,90,.2); border-top-color:var(--accent); animation:pbspin 1s linear infinite; }',
      '.pb-spin .txt { font-size:30px; font-weight:700; text-shadow:0 2px 8px #000; }',
      /* public visé au début d'un film / épisode (façon Netflix) */
      '.pb-aud { position:absolute; left:0; top:28px; display:flex; align-items:center; gap:22px; padding:16px 160px 16px 64px; background:linear-gradient(90deg,rgba(0,0,0,.72),rgba(0,0,0,.45) 60%,transparent); transition:opacity .9s, top .4s; z-index:5; }',
      // Barre du haut du lecteur affichée (« Life Player », heure) : le bandeau passe juste en dessous
      '.pb.pb-topon .pb-aud { top:130px; }',
      '.pb-aud.off { opacity:0; }',
      '.pb-aud .bar { width:8px; height:78px; border-radius:2px; }',
      '.pb-aud .age { font-size:44px; font-weight:800; color:#fff; line-height:1.1; }',
      '.pb-aud .warn { font-size:28px; color:rgba(255,255,255,.92); }',
      '@keyframes pbspin { from { transform:rotate(0deg); } to { transform:rotate(360deg); } }',
      /* barre du haut (films / séries) */
      '.pb .osd-top { display:flex; align-items:center; gap:24px; }',
      '.pb .osd-top .ttl { flex:1; min-width:0; }',
      '.pb .osd-top .clk { color:var(--accent); font-size:38px; font-weight:800; }',
      /* barre du bas (films / séries) */
      '.pb-vrow { display:flex; align-items:center; gap:24px; }',
      '.pb-vrow .st { width:56px; font-size:40px; color:var(--accent); text-align:center; }',
      '.pb-vrow .tm { font-size:28px; min-width:120px; }',
      '.pb-vrow .progress { flex:1; height:12px; }',
      '.pb-vrow2 { display:flex; align-items:center; gap:30px; margin-top:16px; font-size:24px; }',
      '.pb-vrow2 .end { color:var(--accent); font-weight:700; }',
      '.pb-vrow2 .hint { color:var(--muted); }',
      '.pb-vrow2 .pos { margin-left:auto; color:var(--muted); }',
      '.pb-seek { position:absolute; left:50%; top:42%; transform:translate(-50%,-50%); background:rgba(26,11,46,.85); border:3px solid var(--accent);',
      '  border-radius:18px; padding:14px 34px; font-size:40px; font-weight:800; color:var(--accent); }',
      /* bandeau direct */
      '.pb-live { display:flex; align-items:center; gap:30px; }',
      '.pb-live .num { min-width:120px; height:100px; padding:0 16px; border-radius:16px; background:var(--accent); color:var(--on-accent); font-size:56px; font-weight:800; display:flex; align-items:center; justify-content:center; }',
      '.pb-live .lg { width:170px; height:100px; flex:0 0 170px; border-radius:12px; background:#0b0e14; display:flex; align-items:center; justify-content:center; overflow:hidden; color:var(--muted); font-size:36px; font-weight:800; }',
      '.pb-live .lg img { max-width:156px; max-height:88px; }',
      '.pb-live .mid { flex:1; min-width:0; }',
      '.pb-live .nm { display:flex; align-items:center; gap:18px; font-size:36px; font-weight:800; }',
      '.pb-live .nm .chip { font-size:20px; background:var(--danger); }',
      '.pb-live .now { display:flex; align-items:baseline; gap:20px; margin-top:10px; font-size:28px; }',
      '.pb-live .now .pt { color:var(--accent); font-weight:700; flex:1; min-width:0; }',
      '.pb-live .now .tr { color:var(--muted); font-size:24px; }',
      '.pb-live .progress { margin-top:12px; }',
      '.pb-live .nx { margin-top:12px; font-size:24px; color:var(--muted); }',
      '.pb-live .clk { color:var(--accent); font-size:52px; font-weight:800; align-self:flex-start; }',
      '.pb-digits { position:absolute; right:60px; top:50px; min-width:200px; padding:16px 34px; border-radius:20px; background:rgba(26,11,46,.9);',
      '  border:3px solid var(--accent); color:var(--accent); font-size:90px; font-weight:800; text-align:center; }',
      /* menu des pistes */
      '.pb-menu { position:absolute; right:60px; top:70px; bottom:70px; width:600px; background:rgba(26,16,41,.96); border:2px solid var(--violet-light);',
      '  border-radius:22px; padding:24px; display:flex; flex-direction:column; }',
      '.pb-menu .mlist { flex:1; overflow:hidden; position:relative; }',
      '.pb-mhead { color:var(--muted); font-size:22px; font-weight:700; text-transform:uppercase; letter-spacing:2px; padding:18px 18px 8px; }',
      '.pb-mrow { display:flex; align-items:center; gap:16px; padding:14px 18px; border-radius:12px; font-size:28px; }',
      '.pb-mrow .ck { width:34px; color:var(--accent); font-weight:800; }',
      '.pb-mrow.dis { color:var(--muted); }',
      '.pb-mrow.focused { background:var(--accent); color:var(--on-accent); }',
      '.pb-mrow.focused .ck { color:var(--on-accent); }',
      /* erreur */
      '.pb-err { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,.55); }',
      '.pb-err .box { width:1000px; background:var(--panel); border:2px solid var(--violet-light); border-radius:24px; padding:44px 50px; text-align:center; }',
      '.pb-err .ic { font-size:80px; color:var(--danger); line-height:1; }',
      '.pb-err .tt { margin-top:18px; font-size:40px; font-weight:800; color:var(--accent); }',
      '.pb-err .ms { margin-top:18px; font-size:28px; line-height:1.45; }',
      '.pb-err .dt { margin-top:12px; font-size:20px; color:var(--muted); word-break:break-all; }',
      '.pb-err .bt { margin-top:36px; display:flex; justify-content:center; }',
      // « Passer l'intro » et compte à rebours « Épisode suivant », en bas à droite
      '.pb-skip { position:absolute; right:80px; bottom:80px; padding:18px 34px; border-radius:18px; font-size:30px; font-weight:800; color:#1a0b2e; background:linear-gradient(180deg,#f8e7b0,#e2b85a 55%,#b07a22); box-shadow:0 12px 34px rgba(0,0,0,.55); }',
      '.pb-upnext { position:absolute; right:80px; bottom:80px; width:680px; padding:30px 34px; border-radius:24px; background:rgba(20,10,32,.95); border:2px solid rgba(226,184,90,.7); box-shadow:0 20px 60px rgba(0,0,0,.7); }',
      '.pb-upnext .t1 { font-size:34px; font-weight:800; color:var(--accent); }',
      '.pb-upnext .t2 { margin-top:8px; font-size:26px; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }',
      '.pb-upnext .bar { margin-top:18px; height:6px; border-radius:3px; background:rgba(139,92,199,.4); overflow:hidden; }',
      '.pb-upnext .bar > div { height:100%; background:var(--accent); }',
      '.pb-upnext .t3 { margin-top:14px; font-size:22px; color:var(--muted); }',
      /* --- Barres en violet sombre (identité Life Player) --- */
      '.pb-bd { display:inline-block; padding:3px 12px; border-radius:8px; font-size:22px; font-weight:700; background:#3a1a5e; border:2px solid rgba(226,184,90,.28); color:#fff; white-space:nowrap; }',
      'body.lp-diamond .pb-bd:not(.gold) { border-color:rgba(207,198,220,.3); }',
      '.pb-bd.gold { background:linear-gradient(180deg,#f8e7b0,#e2b85a 50%,#b07a22); border-color:#f8e7b0; color:var(--on-accent); }',
      '.bds { display:flex; gap:10px; justify-content:flex-end; }',
      '.pb-dec { position:absolute; left:50px; right:50px; bottom:36px; background:rgba(10,4,18,.95); border:2px solid rgba(226,184,90,.28); border-radius:20px; overflow:hidden; }',
      '.pb-dec .top { display:flex; align-items:center; gap:24px; padding:14px 30px; border-bottom:2px solid #24143a; }',
      '.pb-dec .res { color:var(--muted); font-size:24px; }',
      '.pb-dec .no { background:linear-gradient(180deg,#f8e7b0,#e2b85a 50%,#b07a22); color:var(--on-accent); font-size:28px; font-weight:800; padding:0 16px; border-radius:10px; }',
      '.pb-dec .nm { flex:1; min-width:0; font-size:40px; font-weight:800; }',
      '.pb-dec .dt { color:var(--accent); font-size:26px; }',
      '.pb-dec .clk { color:var(--accent); font-size:48px; font-weight:800; }',
      '.pb-dec .sec { color:var(--accent); font-size:24px; font-weight:700; vertical-align:top; }',
      '.pb-dec .mid { display:flex; align-items:center; gap:30px; padding:18px 30px; border-bottom:2px solid #24143a; }',
      '.pb-dec .lg { width:220px; height:136px; flex:0 0 220px; border-radius:14px; background:#000; border:3px solid var(--accent); display:flex; align-items:center; justify-content:center; overflow:hidden; color:var(--muted); font-size:40px; font-weight:800; }',
      '.pb-dec .lg img { max-width:196px; max-height:116px; }',
      '.pb-dec .prg { flex:1; min-width:0; }',
      '.pb-dec .row { display:flex; align-items:baseline; gap:20px; font-size:30px; }',
      '.pb-dec .row .h { color:var(--accent); font-weight:700; min-width:96px; }',
      '.pb-dec .row .t { flex:1; min-width:0; }',
      '.pb-dec .row .r { color:var(--muted); font-size:24px; }',
      '.pb-dec .row.nx, .pb-dec .row.nx .h { color:var(--muted); font-weight:400; font-size:28px; }',
      '.pb-dec .bar { height:12px; border-radius:6px; background:#24143a; margin:12px 0; overflow:hidden; }',
      '.pb-dec .bar > div { height:100%; background:linear-gradient(180deg,#f8e7b0,#e2b85a 50%,#b07a22); }',
      '.pb-dec .side { display:flex; flex-direction:column; gap:12px; }',
      '.pb-dec .bot { display:flex; align-items:center; gap:34px; padding:10px 30px; font-size:22px; color:var(--muted); }',
      '.pb-dec .bot .sp { flex:1; }',
      '.pb-dec .bot b { color:var(--accent); }',
      '.pb-vtop { position:absolute; left:0; right:0; top:0; display:flex; align-items:flex-start; gap:30px; padding:26px 56px; background:rgba(10,4,18,.92); }',
      '.pb-vtop .bk { font-size:46px; line-height:1; margin-top:4px; }',
      '.pb-vtop .ttlw { flex:1; min-width:0; }',
      '.pb-vtop .ttl { font-size:42px; font-weight:800; }',
      '.pb-vtop .sub { font-size:26px; color:#d8d0e4; margin:4px 0 8px; }',
      '.pb-vtop .bds { justify-content:flex-start; margin-top:6px; }',
      '.pb-vtop .rt { text-align:right; }',
      '.pb-vtop .clk { color:var(--accent); font-size:52px; font-weight:800; line-height:1.1; }',
      '.pb-vtop .end { color:#d8d0e4; font-size:24px; }',
      '.pb-vtop .slp { color:var(--accent); font-size:22px; }',
      '.pb-vbot { position:absolute; left:0; right:0; bottom:0; padding:22px 56px 26px; background:rgba(10,4,18,.92); }',
      '.pb-vbot .prow { display:flex; align-items:center; gap:24px; }',
      '.pb-vbot .tp { color:var(--accent); font-size:30px; font-weight:800; }',
      '.pb-vbot .td { font-size:28px; }',
      '.pb-vbot .tr { color:var(--muted); font-size:24px; }',
      '.pb-vbot .pbar { flex:1; height:12px; border-radius:6px; background:rgba(255,255,255,.2); position:relative; }',
      '.pb-vbot .pbar .fill { height:100%; border-radius:6px; background:linear-gradient(180deg,#f8e7b0,#e2b85a 50%,#b07a22); }',
      '.pb-vbot .pbar .knob { position:absolute; top:50%; width:30px; height:30px; margin:-15px 0 0 -15px; border-radius:50%; background:#fff; border:4px solid var(--accent); }',
      '.pb-vbot .btns { display:flex; align-items:center; margin-top:20px; }',
      '.pb-vbot .btns > * + * { margin-left:10px; }',
      '.pb-vbot .btns .sp { flex:1; min-width:0; }',
      '.pb-vbot .vb { flex:0 0 auto; height:72px; padding:0 16px; display:flex; align-items:center; white-space:nowrap; border-radius:16px; border:2px solid rgba(226,184,90,.28); background:rgba(10,4,18,.4); font-size:25px; font-weight:700; color:#fff; }',
      '.pb-vbot .vb .ic { display:flex; align-items:center; color:var(--accent); }',
      '.pb-vbot .vb .ic svg { width:32px; height:32px; fill:none; stroke:currentColor; stroke-width:2.2; stroke-linecap:round; stroke-linejoin:round; }',
      '.pb-vbot .vb .ic svg .f { fill:currentColor; stroke:none; }',
      '.pb-vbot .vb .lb { margin-left:10px; white-space:nowrap; }',
      '.pb-vbot .vb.skip { padding:0 14px; }',
      '.pb-vbot { padding-left:48px; padding-right:48px; }',
      '.pb-vbot .vb.skip .lb { margin-left:6px; font-size:24px; }',
      '.pb-vbot .vb.focused .ic { color:var(--on-accent); }',
      '.pb-vbot .vb.round { width:84px; height:84px; padding:0; justify-content:center; border-radius:50%; background:#3a1a5e; color:var(--accent); }',
      '.pb-vbot .vb.gold { border-color:var(--accent); color:var(--accent); }',
      '.pb-vbot .vb.focused { background:linear-gradient(180deg,#f8e7b0,#e2b85a 50%,#b07a22); border-color:#f8e7b0; color:var(--on-accent); }',
      '.pb .pb-menu { background:rgba(10,4,18,.97); border-color:rgba(226,184,90,.28); }',
      /* Barre films / séries épurée (style « streaming ») : dégradés, titre en bas, options en texte */
      '.pb .pb-vtop { align-items:center; gap:0; padding:40px 72px 90px; background:linear-gradient(180deg, rgba(10,4,18,.75), rgba(10,4,18,0)); }',
      '.pb .pb-vtop .bk svg { width:42px; height:42px; fill:none; stroke:#fff; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; display:block; }',
      '.pb .pb-vtop .app { font-size:34px; font-weight:500; margin-left:28px; }',
      '.pb .pb-vtop .sp { flex:1; }',
      '.pb .pb-vtop .clk { color:rgba(255,255,255,.85); font-size:34px; font-weight:600; }',
      '.pb .pb-vbot { left:0; right:0; bottom:0; border:0; border-radius:0; padding:150px 96px 48px; background:linear-gradient(180deg, rgba(10,4,18,0) 0%, rgba(10,4,18,.82) 45%, rgba(10,4,18,.96) 100%); }',
      '.pb .pb-vbot .trow { display:flex; align-items:flex-end; }',
      '.pb .pb-vbot .ttlw { flex:1; min-width:0; }',
      '.pb .pb-vbot .ttl { font-size:60px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }',
      '.pb .pb-vbot .sub { font-size:32px; color:rgba(255,255,255,.85); margin-top:6px; }',
      '.pb .pb-vbot .meta { display:flex; align-items:center; margin-top:4px; font-size:24px; color:var(--muted); }',
      '.pb .pb-vbot .meta > * + * { margin-left:18px; }',
      '.pb .pb-vbot .meta .bds { display:flex; margin:0; }',
      '.pb .pb-vbot .meta .bds:empty { display:none; }',
      '.pb .pb-vbot .meta .bds:empty + * { margin-left:0; }',
      '.pb .pb-vbot .meta .slp { color:var(--accent); }',
      '.pb .pb-vbot .prow { margin-top:28px; gap:32px; }',
      '.pb .pb-vbot .tp, .pb .pb-vbot .td { color:#fff; font-size:28px; font-weight:500; }',
      '.pb .pb-vbot .pbar { height:6px; border-radius:3px; background:rgba(139,92,199,.55); }',
      '.pb .pb-vbot .pbar .fill { background:var(--accent); border-radius:3px; }',
      '.pb .pb-vbot .pbar .knob { width:28px; height:28px; margin:-14px 0 0 -14px; background:var(--accent); border:0; }',
      '.pb .pb-vbot .btns { margin-top:28px; }',
      '.pb .pb-vbot .btns > * + * { margin-left:12px; }',
      '.pb .pb-vbot .btns > .skip + .round, .pb .pb-vbot .btns > .round + .skip { margin-left:40px; }',
      '.pb .pb-vbot .vb { border:0; background:transparent; height:auto; font-weight:500; font-size:30px; color:#fff; border-radius:14px; }',
      '.pb .pb-vbot .vb .ic { color:#fff; }',
      '.pb .pb-vbot .vb.txt { padding:16px 24px; font-size:32px; }',
      '.pb .pb-vbot .vb.txt .ic svg { width:48px; height:48px; stroke-width:1.8; }',
      '.pb .pb-vbot .vb.txt .lb { margin-left:18px; }',
      '.pb .pb-vbot .vb.txt.focused { background:rgba(226,184,90,.15); color:var(--accent); font-weight:600; }',
      '.pb .pb-vbot .vb.txt.focused .ic { color:var(--accent); }',
      '.pb .pb-vbot .vb.skip { width:100px; height:100px; padding:0; justify-content:center; border-radius:50%; }',
      '.pb .pb-vbot .vb.skip .ic svg { width:68px; height:68px; stroke-width:1.7; }',
      '.pb .pb-vbot .vb.skip.focused { background:transparent; box-shadow:inset 0 0 0 6px var(--accent); }',
      '.pb .pb-vbot .vb.skip.focused .ic { color:var(--accent); }',
      '.pb .pb-vbot .vb.round { width:120px; height:120px; padding:0; justify-content:center; border-radius:50%; background:var(--accent); }',
      '.pb .pb-vbot .vb.round .ic { color:#1a0b2e; }',
      '.pb .pb-vbot .vb.round .ic svg { width:56px; height:56px; }',
      '.pb .pb-vbot .vb.round.focused { background:linear-gradient(180deg,#f8e7b0,#e2b85a); box-shadow:inset 0 0 0 6px #fff; }',
      '.pb .pb-vbot .vb.pill { padding:20px 36px; border:2px solid rgba(255,255,255,.5); background:rgba(26,11,46,.6); border-radius:24px; font-size:32px; }',
      '.pb .pb-vbot .vb.pill .ic svg { width:40px; height:40px; }',
      '.pb .pb-vbot .vb.pill .lb { margin-left:20px; }',
      '.pb .pb-vbot .vb.pill.focused { background:linear-gradient(180deg,#f8e7b0,#e2b85a 50%,#b07a22); border-color:#f8e7b0; color:#1a0b2e; }',
      '.pb .pb-vbot .vb.pill.focused .ic { color:#1a0b2e; }',
      /* Liste des chaînes par-dessus le direct (touche OK) */
      '.pb .pb-chl { position:absolute; left:0; top:0; bottom:0; width:1120px; padding:44px 70px 40px 48px;',
      '  background:linear-gradient(90deg, rgba(10,4,18,.97) 0%, rgba(10,4,18,.9) 70%, rgba(10,4,18,0) 100%); }',
      '.pb .pb-chl .hd { display:flex; align-items:center; }',
      '.pb .pb-chl .hd .pico { margin-right:20px; }',
      '.pb .pb-chl .hd .tt { font-size:44px; font-weight:800; color:var(--accent); flex:1; }',
      '.pb .pb-chl .hd .ct { font-size:28px; color:var(--muted); }',
      '.pb .pb-chl .hp { font-size:24px; color:var(--muted); margin:8px 0 22px; }',
      '.pb .pb-chl .rw { display:flex; align-items:center; height:96px; padding:0 20px; margin-bottom:6px; border-radius:16px; border:2px solid transparent; }',
      '.pb .pb-chl .rw.cur { background:#3a1a5e; border-color:rgba(226,184,90,.55); }',
      '.pb .pb-chl .rw.focused { background:linear-gradient(90deg,#f8e7b0,#e2b85a,#b07a22); border-color:#e2b85a; }',
      '.pb .pb-chl .no { width:90px; font-size:28px; font-weight:800; color:var(--muted); }',
      '.pb .pb-chl .rw.cur .no { color:var(--accent); }',
      '.pb .pb-chl .lg { width:120px; height:78px; border-radius:10px; background:#1e0d36; display:flex; align-items:center; justify-content:center; margin-right:24px; overflow:hidden; font-weight:800; color:var(--accent); }',
      '.pb .pb-chl .lg img { max-width:110px; max-height:70px; }',
      '.pb .pb-chl .tx { flex:1; min-width:0; }',
      '.pb .pb-chl .nm { font-size:32px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }',
      '.pb .pb-chl .ep { font-size:24px; color:var(--accent); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }',
      '.pb .pb-chl .now { font-size:20px; font-weight:800; padding:4px 12px; border-radius:8px; background:var(--accent); color:#1a0b2e; margin-left:16px; }',
      '.pb .pb-chl .rw.focused .nm, .pb .pb-chl .rw.focused .no { color:#1a0b2e; }',
      '.pb .pb-chl .rw.focused .ep { color:rgba(26,11,46,.75); }',
      '.pb .pb-chl .rw.focused .now { background:#1a0b2e; color:var(--accent); }',
      /* ---- comme Android : bandeau des chaînes ---- */
      '.pb-dec .top { padding:18px 30px; }',
      '.pb-dec .res { font-size:26px; }',
      '.pb-dec .no { font-size:32px; padding:2px 18px; border-radius:12px; }',
      '.pb-dec .nm { font-size:44px; }',
      '.pb-dec .dt { font-size:28px; }',
      '.pb-dec .clk { font-size:62px; line-height:1; color:#fff; background-image:linear-gradient(180deg,#ffffff 0%,#f1eef4 45%,#c9c2d2 65%,#ffffff 100%); -webkit-background-clip:text; background-clip:text; -webkit-text-fill-color:transparent; -webkit-filter:drop-shadow(0 3px 4px rgba(0,0,0,.8)); filter:drop-shadow(0 3px 4px rgba(0,0,0,.8)); }',
      '.pb-dec .sec { font-size:26px; }',
      '.pb-dec .mid { padding:20px 30px; }',
      '.pb-dec .lg { width:240px; height:148px; flex:0 0 240px; border-radius:14px; }',
      '.pb-dec .lg img { max-width:212px; max-height:124px; }',
      '.pb-dec .row { font-size:32px; }',
      '.pb-dec .row .h { min-width:120px; }',
      '.pb-dec .row .r { font-size:28px; }',
      '.pb-dec .row.nx, .pb-dec .row.nx .h { font-size:30px; }',
      '.pb-dec .bar { height:10px; }',
      '.pb-dec .side .bds { display:flex; justify-content:flex-end; }',
      '.pb-dec .side .bds > * + * { margin-left:12px; }',
      '.pb-dec .pb-bd { font-size:24px; padding:4px 14px; border-radius:10px; }',
      '.pb-dec .bot { padding:16px 30px; font-size:26px; }',
      /* ---- comme Android : ligne d\'infos discrète des films (qualité, codecs, fin) ---- */
      '.pb .pb-vbot .meta .vmeta { font-size:24px; color:var(--muted); }'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* ------------------------------------------------------------------ État */
  var S = null;

  function alive(s) { return S === s && !s.left; }

  /** Bandeau « 12+ · violence, langage grossier » en haut à gauche pendant 1 minute au début d'un film ou d'un épisode. */
  function showAudience(s, e) {
    if (s.audEl) { s.audEl.remove(); s.audEl = null; }
    clearTimeout(s.audTimer);
    var it = e && e.item;
    if (!it || !window.LPAudience) return;
    var target = it.kind === 'movie' ? it
      : (it.kind === 'episode' && it.seriesId ? { kind: 'series', id: String(it.seriesId).replace(/^series:/, '') } : null);
    if (!target) return;
    var tok = s.token;
    LPAudience.of(target).then(function (a) {
      if (!alive(s) || tok !== s.token || !a || (a.age == null && !(a.warn && a.warn.length))) return;
      var color = a.age == null ? 'var(--accent)' : a.age <= 0 ? '#2e7d32' : a.age < 12 ? '#9e7a10' : a.age < 16 ? '#d96f12' : a.age < 18 ? '#c4441a' : '#b71c1c';
      var txt = [];
      if (a.age != null) txt.push(el('div.age', { text: a.age <= 0 ? T('sh_age_all') : a.age + '+' }));
      if (a.warn && a.warn.length) txt.push(el('div.warn', { text: a.warn.map(function (w) { return T('sh_w_' + w); }).join(', ') }));
      var bar = el('div.bar'); bar.style.background = color;
      var box = el('div.pb-aud', null, [bar, el('div', null, txt)]);
      s.root.appendChild(box);
      s.audEl = box;
      s.audTimer = setTimeout(function () {
        if (s.audEl !== box) return;
        box.classList.add('off');
        setTimeout(function () { box.remove(); if (s.audEl === box) s.audEl = null; }, 1000);
      }, 60000);
    }, function () {});
  }
  function entry() { return S.list[S.index]; }

  function friendlyError(e, codecs) {
    var x = String(e || '').toUpperCase();
    if (/CONNECTION_FAILED/.test(x) && S && !S.live && !S.wasPlaying) return T('pb_err_vod_server');
    if (/CONNECTION|NETWORK|TIMEOUT|STALLED|MEDIA_ERR_2/.test(x)) return T(S && S.wasPlaying ? 'pb_err_network_lost' : 'pb_err_network');
    if (/NOT_SUPPORTED|UNSUPPORTED|INVALID_FORMAT|CODEC|MEDIA_ERR_3|MEDIA_ERR_4/.test(x)) {
      return T('pb_err_format');
    }
    if (/INVALID_URI|INVALID_URL/.test(x)) return T('pb_err_url');
    return T('pb_err_other');
  }

  /* « Poursuivre la lecture » : clé du film (« movie:id ») ou de la série (« series:id ») + épisode */
  function progressKey(e) {
    var it = e && e.item;
    if (!it) return null;
    if (it.kind === 'movie') return { key: App.favKey(it), ep: null };
    if (it.kind === 'episode' && it.seriesId) return { key: it.seriesId, ep: it.id };
    return null;
  }
  function saveProgress(s) {
    if (!s || s.live || !(s.dur > 0)) return;
    var pk = progressKey(s.list[s.index]);
    if (!pk) return;
    var nx = progressKey(s.list[s.index + 1]);
    App.history.save(pk.key, pk.ep, s.pos || 0, s.dur, nx && nx.key === pk.key ? nx.ep : null);
  }

  /* ---------- Langues mémorisées par série (ou par film) : appliquées aux épisodes suivants */
  function trackKey() { var pk = progressKey(S && S.list[S.index]); return pk ? pk.key : null; }
  function saveTrackPref(ch) {
    var key = trackKey(); if (!key) return;
    var all = U.store.get('track_prefs', {}) || {}, p = all[key] || {};
    if (ch.a) p.a = ch.a;
    if (ch.t) { p.t = ch.t; p.off = false; }
    if (ch.off) { delete p.t; p.off = true; }
    delete all[key]; all[key] = p;
    var ks = Object.keys(all); if (ks.length > 200) delete all[ks[0]];
    U.store.set('track_prefs', all);
  }
  /** Une fois la vidéo lancée : applique la langue audio / les sous-titres choisis pour cette série. */
  function applyTrackPref(s) {
    var key = trackKey(); if (!key) return;
    var p = (U.store.get('track_prefs', {}) || {})[key];
    if (!p) return;
    var tr = Player.tracks();
    function find(list, lang) { for (var i = 0; i < list.length; i++) if (lang && list[i].lang === lang) return list[i].index; return null; }
    var a = find(tr.audio, p.a);
    if (a !== null && a !== s.audioSel) { Player.selectTrack('AUDIO', a); s.audioSel = a; }
    if (p.off) { Player.subtitlesOff(true); s.textSel = null; }
    else { var t = find(tr.text, p.t); if (t !== null) { Player.subtitlesOff(false); Player.selectTrack('TEXT', t); s.textSel = t; } }
  }

  /* ---------- « Passer l'intro » (fin apprise par série) et compte à rebours « Épisode suivant » */
  function isEpisode(s) { var e = s.list[s.index]; return !!(e && e.item && e.item.kind === 'episode'); }
  function introEnd(s) { var key = trackKey(); var m = U.store.get('intro_end', {}) || {}; return key ? m[key] || 0 : 0; }
  function saveIntroEnd(ms) {
    var key = trackKey(); if (!key) return;
    var m = U.store.get('intro_end', {}) || {};
    delete m[key]; m[key] = ms;
    var ks = Object.keys(m); if (ks.length > 200) delete m[ks[0]];
    U.store.set('intro_end', m);
  }
  /** Avance manuelle au début d'un épisode : 10 s plus tard sans autre avance, c'est la fin de l'intro. */
  function learnIntro(s) {
    if (!isEpisode(s) || (s.pos || 0) > 300000) return;
    clearTimeout(s.learnTimer);
    s.learnTimer = setTimeout(function () {
      if (!alive(s) || Player.state !== 'playing') return;
      var at = (s.pos || 0) - 10000;
      if (at >= 20000 && at <= 300000) saveIntroEnd(at);
    }, 10000);
  }
  function updateHelpers(s) {
    if (s.live || s.error) { hideSkip(s); return; }
    var ep = isEpisode(s), pos = s.pos || 0, dur = s.dur || 0;
    // Fin d'épisode : compte à rebours de 10 s
    if (ep && !s.upNext && s.index < s.list.length - 1 && s.upNextCancelled !== s.index &&
        !(s.sleep && SLEEPS[s.sleep] < 0) && dur > 120000 && dur - pos > 0 && dur - pos <= 40000) startUpNext(s);
    // Début d'épisode : « Passer l'intro »
    var end = introEnd(s);
    var show = ep && !s.upNext && pos > 5000 && pos < (end ? end - 3000 : 240000) && !osdVisible() && !s.menu;
    if (show && !s.skipEl) { s.skipEl = el('div.pb-skip', { text: T('pb_skip_intro') }); s.root.appendChild(s.skipEl); }
    else if (!show) hideSkip(s);
  }
  function hideSkip(s) { if (s.skipEl) { s.skipEl.remove(); s.skipEl = null; } }
  function skipIntro(s) {
    var end = introEnd(s), pos = s.pos || 0;
    var target = end > pos ? end : pos + 85000;
    Player.seekBy(target - pos);
    s.pos = target;
    hideSkip(s);
    learnIntro(s);
  }
  function startUpNext(s) {
    var next = s.list[s.index + 1] || {};
    var parts = String(next.title || '').split(' · ');
    s.upNext = { left: 10 };
    s.upNextEl = el('div.pb-upnext', null, [
      el('div.t1'), el('div.t2', { text: parts.length > 1 ? parts.slice(1).join(' · ') : (next.title || '') }),
      el('div.bar', null, [el('div')]), el('div.t3', { text: T('pb_upnext_help') })
    ]);
    s.root.appendChild(s.upNextEl);
    hideSkip(s);
    function draw() {
      if (!s.upNextEl) return;
      s.upNextEl.querySelector('.t1').textContent = T('pb_upnext_in', { n: s.upNext.left });
      s.upNextEl.querySelector('.bar > div').style.width = ((10 - s.upNext.left) * 10) + '%';
    }
    draw();
    s.upNextTimer = setInterval(function () {
      if (!alive(s) || !s.upNext) { clearInterval(s.upNextTimer); return; }
      s.upNext.left--;
      draw();
      if (s.upNext.left <= 0) { stopUpNext(s); start(s.index + 1); }
    }, 1000);
  }
  function stopUpNext(s, cancelled) {
    clearInterval(s.upNextTimer);
    if (s.upNextEl) s.upNextEl.remove();
    s.upNextEl = null; s.upNext = null;
    if (cancelled) s.upNextCancelled = s.index;
  }

  function recordEpisode(e, clear) {
    var it = e && e.item;
    if (!it || it.kind !== 'episode' || !it.seriesId) return;
    var m = U.store.get(LAST_KEY, {}) || {};
    delete m[it.seriesId];
    if (!clear) m[it.seriesId] = it.id;
    var keys = Object.keys(m);
    if (keys.length > 300) delete m[keys[0]];
    U.store.set(LAST_KEY, m);
  }

  /* ------------------------------------------------------------------ Bandeaux */
  function osdVisible() { return !S.osd.classList.contains('off'); }

  function showOsd() {
    if (S.menu) return;
    S.osd.classList.remove('off');
    if (S.top) { S.top.classList.remove('off'); if (S.root) S.root.classList.add('pb-topon'); }
    refreshOsd();
    clearInterval(S.secTimer);
    var s0 = S;
    S.secTimer = setInterval(function () { if (alive(s0) && osdVisible()) refreshOsd(); }, S.live ? 1000 : 1000);
    clearTimeout(S.hideTimer);
    S.hideTimer = setTimeout(function () { if (S && !S.left) { if (S.btnIdx >= 0) { S.btnIdx = -1; } hideOsd(); } }, HIDE_MS + (S.live ? 0 : 3000));
  }

  function hideOsd(force) {
    // en pause (films) ou boutons actifs, le bandeau reste affiché
    if (!force && !S.live && (Player.state === 'paused' || S.btnIdx >= 0)) return;
    clearInterval(S.secTimer);
    clearTimeout(S.hideTimer);
    S.osd.classList.add('off');
    if (S.top) S.top.classList.add('off');
    if (S.root) S.root.classList.remove('pb-topon');
  }

  function refreshOsd() {
    if (S.live) refreshLive(); else refreshVod();
  }

  /* ---------- Direct : barre d'infos façon décodeur, en violet sombre */
  function badge(txt, gold) { return el('span.pb-bd' + (gold ? '.gold' : ''), { text: txt }); }
  function shortCodec(c) { return (c || '').replace(/ \(.*\)$/, ''); }
  function quality(h) { return h >= 2000 ? '4K' : h >= 1000 ? 'FHD' : h >= 700 ? 'HD' : h > 0 ? 'SD' : ''; }
  function aspect(w, h) { if (!w || !h) return ''; var r = w / h; return r > 2.2 ? '21:9' : r > 1.6 ? '16:9' : r > 1.2 ? '4:3' : ''; }

  function buildLive(root) {
    S.resEl = el('span.res');
    S.numEl = el('span.no');
    S.nameEl = el('span.nm.ellipsis');
    S.dateEl = el('span.dt');
    S.clockEl = el('span.clk');
    S.secEl = el('span.sec');
    S.logoEl = el('div.lg');
    S.nowStart = el('span.h'); S.nowEl = el('span.t.ellipsis'); S.leftEl = el('span.r');
    S.barEl = el('div', { style: { width: '0%' } });
    S.nxStart = el('span.h'); S.nextEl = el('span.t.ellipsis'); S.nxDur = el('span.r');
    S.badges1 = el('div.bds'); S.badges2 = el('div.bds');
    S.catEl = el('span'); S.rateEl = el('span');
    S.osd = el('div.osd.pb-dec', null, [
      el('div.top', null, [S.resEl, S.numEl, S.nameEl, S.dateEl, el('span', null, [S.clockEl, S.secEl])]),
      el('div.mid', null, [
        S.logoEl,
        el('div.prg', null, [
          el('div.row', null, [S.nowStart, S.nowEl, S.leftEl]),
          el('div.bar', null, [S.barEl]),
          el('div.row.nx', null, [S.nxStart, S.nextEl, S.nxDur])
        ]),
        el('div.side', null, [S.badges1, S.badges2])
      ]),
      el('div.bot', null, [S.catEl, S.rateEl, el('span.sp'),
        el('span', { html: '<b>▲▼</b> ' + T('pb_hint_channel') }), el('span', { html: '<b>OK</b> ' + T('pb_hint_info') }),
        el('span', { html: '<b>CH</b> ' + T('pb_hint_zap') })])
    ]);
    root.appendChild(S.osd);
    S.digitsEl = el('div.pb-digits.hidden');
    root.appendChild(S.digitsEl);
  }

  function liveHeader() {
    var e = entry() || {};
    S.numEl.textContent = String(S.index + 1);
    S.nameEl.textContent = e.title || '';
    S.logoEl.innerHTML = '';
    var initials = (e.title || '?').slice(0, 2).toUpperCase();
    if (e.logo) {
      S.logoEl.appendChild(el('img', { src: e.logo, onerror: function () { if (this.parentNode) this.parentNode.textContent = initials; } }));
    } else S.logoEl.textContent = initials;
    var it = e.item || {}, cat = '';
    try {
      var d = App.state.catalogs.live && App.state.catalogs.live.data;
      if (d && it.cat) d.categories.forEach(function (c) { if (c.id === it.cat) cat = c.name; });
    } catch (x) {}
    S.catEl.textContent = cat;
    S.headerIdx = S.index;
    S.epgRetry = false;
    S.epg = null;
    renderEpg();
    // Guide demandé seulement quand le zapping s'arrête (450 ms sans appui) : touche maintenue = 1 requête
    clearTimeout(S.epgLoadTimer);
    var s = S;
    S.epgLoadTimer = setTimeout(function () { if (alive(s)) loadEpg(); }, 450);
  }

  function loadEpg() {
    var e = entry(), s = S, idx = S.index;
    if (!e || !e.item || !e.item.id) return;
    App.epg(e.item).then(function (list) {
      if (!alive(s) || s.index !== idx) return;
      s.epg = list || [];
      renderEpg();
    }, function () {});
  }

  function renderEpg() {
    var now = Date.now(), list = S.epg || [], cur = null, nxt = null, i;
    for (i = 0; i < list.length; i++) if (list[i].start <= now && list[i].end > now) { cur = list[i]; break; }
    for (i = 0; i < list.length; i++) if (list[i] !== cur && list[i].start > now) { nxt = list[i]; break; }
    if (cur) {
      S.nowStart.textContent = U.hhmm(cur.start);
      S.nowEl.textContent = cur.title || T('pb_now');
      S.leftEl.textContent = T('pb_left', { n: Math.max(0, Math.round((cur.end - now) / 60000)) });
      var pct = Math.max(0, Math.min(100, (now - cur.start) / Math.max(1, cur.end - cur.start) * 100));
      S.barEl.style.width = pct.toFixed(1) + '%';
    } else {
      S.nowStart.textContent = '';
      S.nowEl.textContent = S.epg ? T('pb_no_epg') : '';
      S.leftEl.textContent = '';
      S.barEl.style.width = '0%';
    }
    S.nxStart.textContent = nxt ? U.hhmm(nxt.start) : '';
    S.nextEl.textContent = nxt ? (nxt.title || '') : '';
    S.nxDur.textContent = nxt ? Math.round((nxt.end - nxt.start) / 60000) + ' min' : '';
  }

  function refreshLive() {
    var n = new Date();
    S.clockEl.textContent = U.hhmm(n.getTime());
    S.secEl.textContent = ':' + (n.getSeconds() < 10 ? '0' : '') + n.getSeconds();
    S.dateEl.textContent = T('pb_days').split('|')[n.getDay()] + ' ' + n.getDate() + ' ' + T('pb_months').split('|')[n.getMonth()] + ' ' + n.getFullYear();
    var si = Player.streamInfo();
    S.resEl.textContent = si.width ? si.width + '×' + si.height : '';
    S.badges1.innerHTML = '';
    [aspect(si.width, si.height), si.vcodec, shortCodec(si.acodec)].forEach(function (b) { if (b) S.badges1.appendChild(badge(b)); });
    var q = quality(si.height); if (q) S.badges1.appendChild(badge(q, true));
    S.badges2.innerHTML = '';
    var it = (entry() || {}).item || {};
    if (it.id && App.isFav(it)) S.badges2.appendChild(badge('★ ' + T('pb_fav')));
    if (it.archive) S.badges2.appendChild(badge(T('pb_replay')));
    if (si.tlang) S.badges2.appendChild(badge('ST'));
    var br = Player.bitrate();
    S.rateEl.textContent = br > 0 ? T('pb_bitrate', { n: br.toFixed(1) }) : '';
    if (S.lastEpgAt !== Math.floor(n.getTime() / 15000)) {
      S.lastEpgAt = Math.floor(n.getTime() / 15000);
      renderEpg();
      // guide dépassé (tous les programmes terminés) : on le redemande (App.epg le garde 30 min en cache)
      var list = S.epg;
      if (list && list.length && list[list.length - 1].end <= Date.now() && !S.epgRetry) { S.epgRetry = true; loadEpg(); }
    }
  }
  function zap(delta) {
    var n = S.list.length;
    if (n < 2) { showOsd(); return; }
    S.index = (S.index + delta + n) % n;
    S.params.index = S.index;
    hideError();
    liveHeader();
    showOsd();
    clearTimeout(S.zapTimer);
    var s = S;
    S.zapTimer = setTimeout(function () { if (alive(s)) start(s.index); }, 450);
  }

  /* ---------- Liste des chaînes (OK pendant le direct) : ▲▼ parcourir, OK regarder, Retour fermer.
     Seules les lignes visibles sont dessinées (des milliers de chaînes possibles). */
  var CHL_ROWS = 9;
  function openChannels() {
    hideOsd(true);
    S.chl = { cur: S.index };
    S.chlList = el('div');
    var ic = window.LPIcon ? window.LPIcon.pico('live', 64) : null;
    S.chlEl = el('div.pb-chl', null, [
      el('div.hd', null, [ic, el('div.tt', { text: T('pb_chl_title') }), el('div.ct', { text: String(S.list.length) })]),
      el('div.hp', { text: T('pb_chl_help') }),
      S.chlList
    ]);
    S.root.appendChild(S.chlEl);
    drawChannels();
  }

  function drawChannels() {
    var n = S.list.length, c = S.chl.cur;
    var first = Math.max(0, Math.min(c - 4, n - CHL_ROWS));
    var box = S.chlList, now = Date.now();
    box.innerHTML = '';
    for (var i = first; i < Math.min(n, first + CHL_ROWS); i++) {
      var e = S.list[i] || {}, it = e.item || {};
      var initials = (e.title || '?').slice(0, 2).toUpperCase();
      var lg = el('div.lg');
      if (e.logo) lg.appendChild(el('img', { src: e.logo, onerror: function () { if (this.parentNode) this.parentNode.textContent = '•'; } }));
      else lg.textContent = initials;
      // Programme en cours, seulement s'il est déjà en mémoire (pas de requête par chaîne)
      var prog = '', cache = it.id && App.state.epg[it.id];
      if (cache && cache.list) for (var j = 0; j < cache.list.length; j++) {
        var p = cache.list[j];
        if (p.start <= now && p.end > now) { prog = p.title || ''; break; }
      }
      box.appendChild(el('div.rw' + (i === S.index ? '.cur' : '') + (i === c ? '.focused' : ''), null, [
        el('div.no', { text: String(i + 1) }),
        lg,
        el('div.tx', null, [el('div.nm', { text: e.title || '' }), prog ? el('div.ep', { text: prog }) : null]),
        i === S.index ? el('span.now', { text: T('pb_chl_now') }) : null
      ]));
    }
  }

  function closeChannels() {
    if (S.chlEl) S.chlEl.remove();
    S.chl = null; S.chlEl = null; S.chlList = null;
  }

  function chlKey(k) {
    var n = S.list.length, c = S.chl.cur;
    if (k === 'back' || k === 'left') { closeChannels(); showOsd(); return true; }
    if (k === 'up') c = (c - 1 + n) % n;
    else if (k === 'down') c = (c + 1) % n;
    else if (k === 'chup' || k === 'pageup') c = Math.max(0, c - CHL_ROWS);
    else if (k === 'chdown' || k === 'pagedown') c = Math.min(n - 1, c + CHL_ROWS);
    else if (k === 'enter') {
      closeChannels();
      if (c !== S.index) zap(c - S.index); else showOsd();
      return true;
    } else if (k === 'stop') return false;
    else return true;
    S.chl.cur = c;
    drawChannels();
    return true;
  }

  function typeDigit(d) {
    if (S.digits.length >= 4) S.digits = '';
    S.digits += d;
    S.digitsEl.textContent = S.digits;
    S.digitsEl.classList.remove('hidden');
    clearTimeout(S.digitTimer);
    var s = S;
    S.digitTimer = setTimeout(function () { if (alive(s)) jumpDigits(); }, 1500);
  }

  function cancelDigits() {
    clearTimeout(S.digitTimer);
    S.digits = '';
    S.digitsEl.classList.add('hidden');
  }

  function jumpDigits() {
    var n = parseInt(S.digits, 10);
    cancelDigits();
    if (!n || n < 1 || n > S.list.length) { UI.toast(T('pb_no_channel', { n: isNaN(n) ? '' : n }), 2500); return; }
    if (n - 1 === S.index) { showOsd(); return; }
    zap(n - 1 - S.index);
  }

  /* ---------- Films / séries : barre épurée en violet sombre, 10 options */
  var FORMATS = ['fit', 'zoom', 'stretch'];   // taille de l'image ; la valeur de départ vient des Réglages (pic_size)
  var FMT_KEYS = { fit: 'pb_fmt_fit', zoom: 'pb_fmt_zoom', stretch: 'pb_fmt_stretch' };
  function savedFormat() { var i = FORMATS.indexOf(U.store.get('pic_size', 'fit')); return i < 0 ? 0 : i; }
  var SLEEPS = [0, 30, 60, 120, -1];   // minutes ; -1 = fin de l'épisode

  function buildVod(root) {
    S.titleEl = el('div.ttl.ellipsis');
    S.subEl = el('div.sub');
    S.vbadges = el('div.bds');
    S.clockEl = el('div.clk');
    S.endEl = el('div.end');
    S.sleepEl = el('div.slp');
    // Haut : simple dégradé, retour + nom de l'appli, heure à droite
    S.top = el('div.osd-top.pb-vtop', null, [
      el('span.bk', { html: svg('<path d="M20 12H4M10 6l-6 6 6 6"/>') }),
      el('div.app', { text: 'Life Player' }),
      el('div.sp'),
      S.clockEl
    ]);
    S.posEl = el('div.tp');
    S.durEl = el('div.td');
    S.remEl = el('div.tr');
    S.barEl = el('div.fill', { style: { width: '0%' } });
    S.knob = el('div.knob', { style: { left: '0%' } });
    S.btnRow = el('div.btns');
    S.nextSlot = el('div.nxs');
    // Bas : titre + sous-titre (+ infos discrètes), « Épisode suivant », progression fine, commandes épurées
    S.osd = el('div.osd.pb-vbot', null, [
      el('div.trow', null, [
        el('div.ttlw', null, [S.titleEl, S.subEl, el('div.meta', null, [S.vbadges, S.endEl, S.sleepEl])]),
        S.nextSlot
      ]),
      el('div.prow', null, [S.posEl, el('div.pbar', null, [S.barEl, S.knob]), S.durEl]),
      S.btnRow
    ]);
    S.badge = el('div.badge-center.hidden', { text: '❚❚' });
    S.seekEl = el('div.pb-seek.hidden');
    S.fmt = savedFormat(); Player.setFormat(FORMATS[S.fmt]); S.sleep = 0; S.sleepAt = 0; S.btnIdx = -1;
    root.appendChild(S.top);
    root.appendChild(S.osd);
    root.appendChild(S.badge);
    root.appendChild(S.seekEl);
  }

  /* Icônes dessinées (SVG) : les symboles Unicode s'affichent mal ou en emoji sur certaines télés */
  function svg(d) { return '<svg viewBox="0 0 24 24">' + d + '</svg>'; }
  var VICON = {
    play: svg('<path class="f" d="M7 4.5v15l12.5-7.5z"/>'),
    pause: svg('<rect class="f" x="6" y="4.5" width="4.2" height="15" rx="1.2"/><rect class="f" x="13.8" y="4.5" width="4.2" height="15" rx="1.2"/>'),
    back: svg('<path d="M4.5 12a8 8 0 1 0 2.4-5.7"/><path d="M4.5 3v4.5H9"/><text class="f" x="12.4" y="15.6" font-size="7.6" font-weight="700" text-anchor="middle">10</text>'),
    fwd: svg('<path d="M19.5 12a8 8 0 1 1-2.4-5.7"/><path d="M19.5 3v4.5H15"/><text class="f" x="11.6" y="15.6" font-size="7.6" font-weight="700" text-anchor="middle">30</text>'),
    audio: svg('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
    subs: svg('<path d="M4 5h16v11H10l-4 3.5V16H4z"/><path d="M8 9.5h8M8 12.5h5"/>'),
    format: svg('<path d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4"/><rect x="7" y="8" width="10" height="8" rx="1"/>'),
    sleep: svg('<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>'),
    episodes: svg('<path d="M12 4l9 4.5-9 4.5-9-4.5z"/><path d="M3 12.5l9 4.5 9-4.5M3 16l9 4.5 9-4.5"/>'),
    next: svg('<path class="f" d="M4 5v14l10-7z"/><rect class="f" x="16" y="5" width="3.2" height="14" rx="1"/>')
  };

  /** Les boutons : [id, icône, libellé] ; Épisodes et Suivant seulement pour les séries. */
  function vodButtons() {
    var b = [['back', VICON.back, ''], ['play', VICON[Player.state === 'paused' ? 'play' : 'pause'], ''], ['fwd', VICON.fwd, ''], ['sp', '', ''],
      ['audio', VICON.audio, T('pb_audio')], ['subs', VICON.subs, T('pb_subtitles')], ['format', VICON.format, T(FMT_KEYS[FORMATS[S.fmt]])],
      ['sleep', VICON.sleep, S.sleep ? sleepName(S.sleep) : T('pb_sleep')]];
    if (S.list.length > 1) b.push(['episodes', VICON.episodes, T('pb_episodes')]);
    // « Épisode suivant » : affiché au-dessus de la progression, atteint avec ▶ après la dernière option
    if (S.list.length > 1 && S.index < S.list.length - 1) b.push(['next', VICON.next, T('pb_next_ep_btn')]);
    return b;
  }
  function sleepName(i) { return SLEEPS[i] < 0 ? T('pb_sleep_end') : SLEEPS[i] >= 60 ? (SLEEPS[i] / 60) + ' h' : SLEEPS[i] + ' min'; }

  function drawButtons() {
    S.btnRow.innerHTML = '';
    S.nextSlot.innerHTML = '';
    S.btnDefs = vodButtons().filter(function (b) { return b[0] !== 'sp'; });
    var all = vodButtons();
    var k = 0;
    all.forEach(function (b) {
      if (b[0] === 'sp') { S.btnRow.appendChild(el('div.sp')); return; }
      var i = k++;
      var cls = b[0] === 'play' ? '.round' : (b[0] === 'back' || b[0] === 'fwd') ? '.skip' : b[0] === 'next' ? '.pill' : '.txt';
      var node = el('div.vb' + cls + (i === S.btnIdx ? '.focused' : ''), null, [
        el('span.ic', { html: b[1] }), b[2] ? el('span.lb', { text: b[2] }) : null
      ]);
      (b[0] === 'next' ? S.nextSlot : S.btnRow).appendChild(node);
    });
  }

  function vodHeader() {
    var e = entry() || {};
    // « Série · S01E03 · Le col » → titre « Série », sous-titre « S1 · E3 — Le col »
    var parts = String(e.title || '').split(' · ');
    var sub = S.list.length > 1 ? T('pb_ep_of', { i: S.index + 1, n: S.list.length }) : '';
    if (parts.length >= 3) {
      var m = /S(\d+)\s*E(\d+)/i.exec(parts[1]);
      sub = (m ? 'S' + parseInt(m[1], 10) + ' · E' + parseInt(m[2], 10) : parts[1]) + ' — ' + parts.slice(2).join(' · ');
    }
    S.titleEl.textContent = parts.length >= 3 ? parts[0] : (e.title || '');
    S.subEl.textContent = sub;
    S.pos = 0; S.dur = 0;
    refreshVod();
  }

  function refreshVod() {
    var now = Date.now();
    S.clockEl.textContent = U.hhmm(now);
    var pos = S.pos || 0, dur = S.dur || 0;
    S.posEl.textContent = U.duration(pos);
    S.durEl.textContent = dur > 0 ? U.duration(dur) : '--:--';
    var pct = dur > 0 ? Math.min(100, pos / dur * 100).toFixed(2) + '%' : '0%';
    S.barEl.style.width = pct; S.knob.style.left = pct;
    // Comme Android : une seule ligne discrète « FHD · H.264 · AC3 5.1 · Fin à 19:54 · ☾ 30 min »
    var si = Player.streamInfo(), parts = [];
    var q = quality(si.height); if (q) parts.push(q);
    if (si.vcodec) parts.push(si.vcodec);
    if (si.acodec) parts.push(shortCodec(si.acodec) + (si.channels === 6 ? ' 5.1' : si.channels === 8 ? ' 7.1' : si.channels === 2 ? ' 2.0' : ''));
    if (dur > 0) parts.push(T('pb_ends_at', { t: U.hhmm(now + Math.max(0, dur - pos)) }));
    if (S.sleep) parts.push('☾ ' + sleepName(S.sleep));
    S.vbadges.innerHTML = '';
    S.endEl.textContent = '';
    S.sleepEl.textContent = '';
    if (parts.length) S.vbadges.appendChild(el('span.vmeta', { text: parts.join('  ·  ') }));
    drawButtons();
  }

  function seek(deltaMs) {
    // Les appuis sont additionnés et un seul saut part 700 ms après le dernier : 1 requête au serveur
    // au lieu d'une par appui. Le saut vise une position absolue : juste même si un saut précédent est en cours.
    var s = S;
    if (s.seekTarget == null) { s.seekTarget = s.pos || 0; s.seekTotal = 0; }
    s.seekTarget = Math.max(0, s.seekTarget + deltaMs);
    if (s.dur > 0) s.seekTarget = Math.min(s.seekTarget, s.dur);
    s.seekTotal += deltaMs;
    s.pos = s.seekTarget;
    clearTimeout(s.seekSend);
    s.seekSend = setTimeout(function () {
      var tg = s.seekTarget; s.seekTarget = null;
      if (alive(s) && tg != null) { s.seekSentAt = Date.now(); Player.seekTo(tg); }
    }, 700);
    var tot = s.seekTotal;
    s.seekEl.textContent = (tot < 0 ? '−' : '+') + Math.abs(tot / 1000) + ' s';
    s.seekEl.classList.remove('hidden');
    clearTimeout(s.seekTimer);
    s.seekTimer = setTimeout(function () { if (S && S.seekEl) S.seekEl.classList.add('hidden'); }, 1200);
    showOsd();
  }

  function togglePause() {
    if (Player.state === 'paused') Player.resume();
    else if (Player.state === 'playing' || Player.state === 'buffering') Player.pause();
    showOsd();
  }

  function setSleep() {
    S.sleep = (S.sleep + 1) % SLEEPS.length;
    clearTimeout(S.sleepTimer);
    var m = SLEEPS[S.sleep], s = S;
    if (m > 0) S.sleepTimer = setTimeout(function () { if (alive(s)) { Player.stop(); App.back(); } }, m * 60000);
    UI.toast(S.sleep ? T('pb_sleep_now', { t: sleepName(S.sleep) }) : T('pb_sleep_off'), 2500);
  }

  function doButton(id) {
    if (id === 'play') togglePause();
    else if (id === 'back') seek(-10000);
    else if (id === 'fwd') seek(30000);
    else if (id === 'restart') { Player.seekBy(-(S.pos || 0) - 1000); S.pos = 0; showOsd(); }
    else if (id === 'audio' || id === 'subs') { S.btnIdx = -1; openMenu(); return; }
    else if (id === 'format') { S.fmt = (S.fmt + 1) % FORMATS.length; Player.setFormat(FORMATS[S.fmt]); UI.toast(T('pb_fmt_now', { t: T(FMT_KEYS[FORMATS[S.fmt]]) }), 2000); }
    else if (id === 'sleep') setSleep();
    else if (id === 'episodes') { S.btnIdx = -1; openEpisodes(); return; }
    else if (id === 'next') { if (S.index < S.list.length - 1) start(S.index + 1); }
    showOsd();
    refreshVod();
  }

  /** Liste des épisodes dans le panneau de droite (même mécanique que le menu des pistes). */
  function openEpisodes() {
    var rows = [{ head: T('pb_episodes') }];
    S.list.forEach(function (e, i) { rows.push({ type: 'EP', index: i, label: (i + 1) + '. ' + (e.title || ''), sel: i === S.index }); });
    hideOsd(true);
    S.menu = { rows: rows, cur: S.index + 1 };
    S.menuList = el('div.mlist');
    S.menuEl = el('div.pb-menu', null, [S.menuList]);
    S.root.appendChild(S.menuEl);
    drawMenu();
  }
  /* ---------- Menu des pistes */
  function openMenu() {
    var tr = Player.tracks();
    var rows = [{ head: T('pb_audio') }];
    if (!tr.audio.length) rows.push({ dis: true, label: T('pb_no_tracks') });
    tr.audio.forEach(function (a, i) {
      rows.push({ type: 'AUDIO', index: a.index,
        label: langName(a.lang, i + 1) + (a.codec ? ' · ' + a.codec : '') + (a.unsupported ? ' (' + T('pb_unsupported') + ')' : ''),
        sel: S.audioSel === null ? i === 0 : S.audioSel === a.index });
    });
    rows.push({ head: T('pb_subtitles') });
    rows.push({ type: 'OFF', label: T('pb_sub_off'), sel: S.textSel === null });
    tr.text.forEach(function (t, i) {
      rows.push({ type: 'TEXT', index: t.index, label: langName(t.lang, i + 1), sel: S.textSel === t.index });
    });
    var cur = 0;
    for (var i = 0; i < rows.length; i++) if (selectable(rows[i])) { cur = i; if (rows[i].sel) break; }
    // sur la ligne choisie de la première section
    for (var j = 0; j < rows.length; j++) if (selectable(rows[j]) && rows[j].sel) { cur = j; break; }
    hideOsd(true);
    S.menu = { rows: rows, cur: cur };
    S.menuList = el('div.mlist');
    S.menuEl = el('div.pb-menu', null, [S.menuList]);
    S.root.appendChild(S.menuEl);
    drawMenu();
  }

  function selectable(r) { return r && !r.head && !r.dis; }

  function drawMenu() {
    var m = S.menu, list = S.menuList, focusedEl = null;
    list.innerHTML = '';
    var inner = el('div');
    m.rows.forEach(function (r, i) {
      var node;
      if (r.head) node = el('div.pb-mhead', { text: r.head });
      else {
        node = el('div.pb-mrow' + (r.dis ? '.dis' : '') + (i === m.cur ? '.focused' : ''), null, [
          el('span.ck', { text: r.sel ? '✓' : '' }), el('span.ellipsis', { text: r.label })
        ]);
        if (i === m.cur) focusedEl = node;
      }
      inner.appendChild(node);
    });
    list.appendChild(inner);
    if (focusedEl) {
      var top = focusedEl.offsetTop, h = list.clientHeight;
      if (top + focusedEl.offsetHeight > list.scrollTop + h) list.scrollTop = top + focusedEl.offsetHeight - h + 20;
      else if (top < list.scrollTop) list.scrollTop = Math.max(0, top - 60);
    }
  }

  function closeMenu() {
    if (S.menuEl) S.menuEl.remove();
    S.menu = null; S.menuEl = null; S.menuList = null;
    showOsd();
  }

  function menuKey(k) {
    var m = S.menu, i;
    if (k === 'back' || k === 'left') { closeMenu(); return true; }
    if (k === 'up' || k === 'down') {
      var d = k === 'up' ? -1 : 1;
      for (i = m.cur + d; i >= 0 && i < m.rows.length; i += d) if (selectable(m.rows[i])) { m.cur = i; break; }
      drawMenu();
      return true;
    }
    if (k === 'enter') {
      var r = m.rows[m.cur];
      if (!selectable(r)) return true;
      if (r.type === 'EP') { closeMenu(); if (r.index !== S.index) start(r.index); return true; }
      var trs = Player.tracks();
      function langOf(list, idx) { for (var q = 0; q < list.length; q++) if (list[q].index === idx) return list[q].lang || ''; return ''; }
      if (r.type === 'AUDIO') {
        Player.selectTrack('AUDIO', r.index);
        S.audioSel = r.index;
        m.rows.forEach(function (x) { if (x.type === 'AUDIO') x.sel = x === r; });
        saveTrackPref({ a: langOf(trs.audio, r.index) });
      } else {
        if (r.type === 'OFF') { Player.subtitlesOff(true); S.textSel = null; saveTrackPref({ off: true }); }
        else { Player.subtitlesOff(false); Player.selectTrack('TEXT', r.index); S.textSel = r.index; saveTrackPref({ t: langOf(trs.text, r.index) }); }
        m.rows.forEach(function (x) { if (x.type === 'TEXT' || x.type === 'OFF') x.sel = x === r; });
      }
      drawMenu();
      return true;
    }
    if (k === 'stop') return false;
    return true;
  }

  /* ---------- Erreur */
  function showError(msg, detail) {
    S.error = true;
    stopUpNext(S); hideSkip(S);
    S.spin.classList.add('hidden');
    if (S.badge) S.badge.classList.add('hidden');
    if (S.menu) { S.menuEl.remove(); S.menu = null; }
    if (S.chl) closeChannels();
    var retry = UI.button(T('pb_retry'), '↻', { primary: true, onSelect: function () { start(S.index, S.wasPlaying && !S.live ? S.pos : 0); } });
    var back = UI.button(T('back'), '↩', { onSelect: function () { Player.stop(); App.back(); } });
    // Signaler la panne au panel (une fois par vidéo)
    var s = S, idx = S.index, reportBtn = null;
    if (window.Panel && Panel.report) {
      reportBtn = UI.button(T(s.reportedIdx === idx ? 'pb_reported' : 'pb_report'), '⚑', { onSelect: function () {
        if (s.reportedIdx === idx) return;
        s.reportedIdx = idx;
        reportBtn.querySelector('.t').textContent = T('pb_reported');
        var e = s.list[idx] || {}, it = e.item || {};
        var kind = s.live ? 'live' : it.kind === 'episode' ? 'episode' : 'movie';
        var catName = '';
        var cd = App.state.catalogs[s.live ? 'live' : it.kind === 'episode' ? 'series' : 'movie'];
        var catId = it.kind === 'episode' ? it.seriesCat : it.cat;
        if (cd && cd.data && cd.data.categories) cd.data.categories.forEach(function (c) { if (c.id === catId) catName = c.name; });
        var src = App.state.source || {};
        Panel.report(kind, e.title || it.name || '', catName, src.name || src.server || src.url || '', detail ? msg + ' [' + detail + ']' : msg).then(function (r) {
          UI.toast(T(r === 'ok' ? 'pb_report_sent' : r === 'dup' ? 'pb_report_dup' : r === 'too_many' ? 'pb_report_many' : 'pb_report_fail'), 4000);
        });
      } });
      reportBtn.style.marginLeft = '24px';
    }
    back.style.marginLeft = '24px';
    S.errEl.innerHTML = '';
    S.errEl.appendChild(el('div.box', null, [
      el('div.ic', { text: '⚠' }),
      el('div.tt', { text: T('pb_error') }),
      el('div.ms', { text: msg }),
      el('div.bt', null, [retry, back, reportBtn])
    ]));
    S.errEl.classList.remove('hidden');
    S.retryBtn = retry;
    showOsd();
    if (Nav.scope && Nav.scope.contains(S.errEl)) Nav.focus(retry);   // sinon : firstFocus au montage de l'écran
  }

  function hideError() {
    if (!S.error) return;
    S.error = false;
    S.errEl.innerHTML = '';
    S.errEl.classList.add('hidden');
  }

  /* ------------------------------------------------------------------ Lecture */
  /** Catégorie (films / séries) de la vidéo en cours, pour signaler les serveurs hors service dans la liste. */
  function catOf(e) {
    var it = e && e.item;
    if (!it || !window.VodHealth) return null;
    if (it.kind === 'movie' && it.cat) return { kind: 'movie', id: it.cat };
    if (it.kind === 'episode' && it.seriesCat) return { kind: 'series', id: it.seriesCat };
    return null;
  }
  function noteResult(e, ok, err) {
    var c = catOf(e);
    if (!c) return;
    if (ok) { VodHealth.mark(c.kind, c.id, 'ok'); return; }
    if (!/CONNECTION_FAILED/.test(String(err))) return;
    // Le compte répond mais pas la vidéo : c'est le serveur de la catégorie qui est hors service
    var p = App.state.provider;
    if (p && p.check) p.check().then(function () { VodHealth.mark(c.kind, c.id, 'dead'); }, function () {});
  }

  function onState(st) {
    S.spin.classList.toggle('hidden', st !== 'buffering' || S.error);
    if (S.badge) S.badge.classList.toggle('hidden', st !== 'paused');
    if (!S.live) {
      refreshVod();
      if (st === 'paused') { clearTimeout(S.hideTimer); if (!S.menu) { S.osd.classList.remove('off'); S.top.classList.remove('off'); } }
      else if (st === 'playing' && osdVisible()) showOsd();
    }
  }

  function onEnd() {
    if (S.live) { showError(T('pb_err_ended'), ''); return; }
    if (S.dur > 0) S.pos = S.dur;   // vu en entier
    saveProgress(S);
    if (S.sleep && SLEEPS[S.sleep] < 0) { Player.stop(); App.back(); return; }
    var next = S.index + 1;
    if (next < S.list.length) {
      UI.toast(T('pb_next_ep', { t: S.list[next].title || '' }), 3500);
      start(next);
      return;
    }
    recordEpisode(entry(), true);
    Player.stop();
    App.back();
  }

  function start(i, resumeAt) {
    var s = S;
    var e = s.list[i];
    clearTimeout(s.zapTimer);
    if (s.started && s.index !== i) saveProgress(s);   // vidéo précédente (épisode suivant…)
    s.started = true;
    stopUpNext(s); hideSkip(s); clearTimeout(s.learnTimer);
    s.tracksApplied = false;
    s.index = i;
    s.dur = 0; s.pos = 0; s.savedAt = 0;
    // Reprise là où on s'était arrêté (sauf reprise après coupure, déjà donnée)
    if (!s.live && !resumeAt) { var pk = progressKey(e); if (pk) resumeAt = App.history.resumeAt(pk.key, pk.ep); }
    if (s.live && e) App.history.addLive(e.item || (e.kind === 'live' ? e : null));
    s.params.index = i;
    var tok = ++s.token;
    s.noted = false;
    s.wasPlaying = false;
    s.reconnecting = false;
    hideError();
    s.audioSel = null; s.textSel = null;
    if (!s.live) { vodHeader(); showAudience(s, e); }
    else if (s.headerIdx !== i) liveHeader();
    showOsd();
    if (!e || !e.url) { showError(T('pb_err_url'), ''); return; }
    recordEpisode(e, false);
    // Dernière chaîne regardée : reprise en fond de la tuile « TV en direct » de l'accueil
    if (s.live && window.LPLastChannel) LPLastChannel.save(e);
    s.spin.classList.remove('hidden');
    Player.setRect(null);
    Player.play(e.url, {
      onState: function (st) {
        if (!alive(s) || tok !== s.token) return;
        if (st === 'playing' && !s.live && !s.noted) { s.noted = true; noteResult(e, true); }
        if (st === 'playing' && s.reconnecting) { s.reconnecting = false; UI.toast(T('pb_reconnected'), 2500); }
        onState(st);
      },
      onNotice: function (n) {
        if (!alive(s) || tok !== s.token || !n) return;
        if (n.type === 'audio_switch') UI.toast(T('pb_audio_switch', { from: n.from, to: n.to }), 5000);
        else if (n.type === 'audio_bad') UI.toast(T('pb_audio_bad', { codec: n.codec }), 6000);
        else if (n.type === 'engine2') UI.toast(T('pb_engine2'), 3000);
        else if (n.type === 'reconnect') {
          s.wasPlaying = true; s.reconnecting = true;
          UI.toast(T('pb_reconnect', { n: n.attempt, max: n.max }), 4000);
        }
        if (n.type === 'audio_switch') s.audioSel = n.index;
      },
      onTime: function (t) {
        if (!alive(s) || tok !== s.token || s.live) return;
        // Pendant un saut demandé ou en cours, on garde la position visée (le lecteur donne encore l'ancienne)
        if (s.seekTarget != null || Date.now() - (s.seekSentAt || 0) < 1500) { if (t.dur > 0) s.dur = t.dur; return; }
        s.pos = t.pos || 0;
        if (t.dur > 0) s.dur = t.dur;
        // Position notée toutes les 10 s
        if (Date.now() - (s.savedAt || 0) > 10000) { s.savedAt = Date.now(); saveProgress(s); }
        // Langues de la série appliquées une fois la vidéo lancée (les pistes sont alors connues)
        if (!s.tracksApplied && s.pos > 1500) { s.tracksApplied = true; applyTrackPref(s); }
        updateHelpers(s);
        if (osdVisible()) refreshVod();
      },
      onError: function (err, codecs) {
        if (!alive(s) || tok !== s.token) return;
        if (!s.live && !s.wasPlaying) noteResult(e, false, err);
        s.reconnecting = false;
        showError(friendlyError(err, codecs), err + (codecs ? ' · ' + codecs : ''));
      },
      onEnd: function () { if (alive(s) && tok === s.token) onEnd(); }
    }, { live: s.live, resumeAt: resumeAt || 0 });
  }

  function render(params) {
    Player.setFormat(U.store.get('pic_size', 'fit'));   // chaînes en direct comme films : taille choisie dans les Réglages
    injectCss();
    var list = params.list || [];
    var s = S = {
      list: list, index: Math.max(0, Math.min(params.index || 0, list.length - 1)), live: !!params.live, params: params,
      token: 0, left: false, error: false, menu: null, digits: '', epg: null, pos: 0, dur: 0, audioSel: null, textSel: null,
      hideTimer: null, zapTimer: null, digitTimer: null, seekTimer: null, tick: null
    };
    var root = el('div.pb');
    s.root = root;
    if (s.live) buildLive(root); else buildVod(root);
    s.spin = el('div.pb-spin', null, [el('div.ring'), el('div.txt', { text: T('loading') })]);
    root.appendChild(s.spin);
    s.errEl = el('div.pb-err.hidden');
    root.appendChild(s.errEl);

    s.tick = setInterval(function () {
      if (!alive(s)) { clearInterval(s.tick); return; }
      if (osdVisible()) refreshOsd();
    }, 15000);

    start(s.index);
    return root;
  }

  function key(k) {
    if (!S) return false;
    if (S.menu) return menuKey(k);
    if (S.chl) return chlKey(k);

    // Compte à rebours « Épisode suivant » : OK = tout de suite, Retour = annuler
    if (S.upNext) {
      if (k === 'enter') { stopUpNext(S); start(S.index + 1); return true; }
      if (k === 'back') { stopUpNext(S, true); return true; }
    }
    // « Passer l'intro » affiché (barre fermée) : OK saute l'intro
    if (S.skipEl && !S.live && S.btnIdx < 0 && k === 'enter') { skipIntro(S); return true; }

    if (k === 'back') {
      if (S.live && S.digits) { cancelDigits(); return true; }
      if (!S.live && S.btnIdx >= 0) { S.btnIdx = -1; hideOsd(true); return true; }
      Player.stop();
      return false;
    }
    if (k === 'stop') { Player.stop(); App.back(); return true; }

    if (S.live) {
      if (k === 'chup' || k === 'up') { cancelDigits(); zap(-1); return true; }
      if (k === 'chdown' || k === 'down') { cancelDigits(); zap(1); return true; }
      if (k.indexOf('digit') === 0) { typeDigit(k.slice(5)); showOsd(); return true; }
      if (S.error) return false;                  // boutons Réessayer / Retour
      if (k === 'enter' && S.digits) { jumpDigits(); return true; }
      // OK : liste des chaînes ; Info : bandeau de la chaîne
      if (k === 'enter' && S.list.length > 1) { openChannels(); return true; }
      if (k === 'enter' || k === 'info') {
        if (osdVisible()) hideOsd(true); else showOsd();
        return true;
      }
      showOsd();
      return true;
    }

    // Films / séries
    if (S.error) return false;
    // Boutons de la barre actifs : ◀ ▶ pour choisir, OK pour lancer, ▲ ou Retour pour revenir à l'avance rapide
    if (S.btnIdx >= 0) {
      var n = S.btnDefs ? S.btnDefs.length : 0;
      if (k === 'left') { S.btnIdx = Math.max(0, S.btnIdx - 1); drawButtons(); showOsd(); return true; }
      if (k === 'right') { S.btnIdx = Math.min(n - 1, S.btnIdx + 1); drawButtons(); showOsd(); return true; }
      if (k === 'enter') { var id = S.btnDefs[S.btnIdx][0]; doButton(id); return true; }
      // ▲ : d'abord « Épisode suivant » (affiché au-dessus de la barre), puis retour à l'avance rapide ; ▼ revient aux boutons
      var nextIdx = -1;
      for (var bi = 0; bi < n; bi++) if (S.btnDefs[bi][0] === 'next') nextIdx = bi;
      if (k === 'up') {
        S.btnIdx = nextIdx >= 0 && S.btnIdx !== nextIdx ? nextIdx : -1;
        drawButtons(); showOsd(); return true;
      }
      if (k === 'down' && S.btnIdx === nextIdx) { S.btnIdx = 1; drawButtons(); showOsd(); return true; }
    }
    if (k === 'down' || (k === 'enter' && !osdVisible())) { S.btnIdx = 1; showOsd(); refreshVod(); return true; }
    if (k === 'enter' || k === 'playpause') { togglePause(); return true; }
    if (k === 'play') { if (Player.state === 'paused') Player.resume(); showOsd(); return true; }
    if (k === 'pause') { if (Player.state !== 'paused') Player.pause(); showOsd(); return true; }
    if (k === 'left' || k === 'rewind') { seek(-10000); return true; }
    if (k === 'right' || k === 'forward') { seek(30000); learnIntro(S); return true; }
    if (k === 'info') { if (osdVisible()) hideOsd(true); else showOsd(); return true; }
    // CH+ / CH− : épisode suivant / précédent
    if (k === 'chup' && S.index < S.list.length - 1) { start(S.index + 1); return true; }
    if (k === 'chdown' && S.index > 0) { start(S.index - 1); return true; }
    showOsd();
    return true;
  }

  function leave() {
    if (!S) return;
    saveProgress(S);
    stopUpNext(S); clearTimeout(S.learnTimer);
    S.left = true;
    clearTimeout(S.hideTimer); clearTimeout(S.zapTimer); clearTimeout(S.digitTimer); clearTimeout(S.seekTimer); clearTimeout(S.seekSend); clearTimeout(S.epgLoadTimer);
    clearInterval(S.tick); clearInterval(S.secTimer); clearTimeout(S.sleepTimer);
    Player.stop();
  }

  App.register('playback', {
    render: render, key: key, leave: leave,
    firstFocus: function () { return S && S.error ? S.retryBtn : null; }
  });
})();

;
/* Life Player · écrans « Favoris » et « Recherche » (code commun).
   Onglets Chaînes / Films / Séries, liste virtuelle (chaînes) ou grille d'affiches (films, séries).
   Compatible télés Samsung 2018 (Chromium 56) : pas de ?. ni ?? ni spread ni async. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      col_fav_title: 'Favoris',
      col_search_title: 'Recherche',
      col_live: 'Chaînes',
      col_movies: 'Films',
      col_series: 'Séries',
      col_search_ph: 'Rechercher une chaîne, un film, une série…',
      col_clear: 'Vider',
      col_clear_q: 'Retirer les {n} favoris de « {kind} » ?',
      col_cleared: 'Favoris « {kind} » vidés',
      col_nothing_clear: 'Aucun favori à retirer ici.',
      col_count: '{n} favori(s)',
      col_fav_help: 'OK : ouvrir · Appui long : retirer des favoris',
      col_search_min: 'Tapez au moins 2 lettres',
      col_results: '{n} résultat(s)',
      col_capped: '(les {n} premiers)',
      col_search_help: 'OK : ouvrir · Appui long : ajouter / retirer des favoris',
      col_fav_empty: 'Aucun favori ici pour l\'instant',
      col_fav_empty_hint: 'Maintenez OK sur une chaîne, un film ou une série pour l\'ajouter à vos favoris.',
      col_no_result: 'Aucun résultat',
      col_no_result_hint: 'Essayez un autre mot, ou regardez dans les autres onglets.',
      col_type_hint: 'Choisissez le champ de recherche et appuyez sur OK pour ouvrir le clavier.',
      col_no_source: 'Aucune playlist n\'est configurée.',
      col_erase: 'Effacer',
      col_results_for: 'Résultats pour « {q} »',
      col_fav_total_one: '{n} favori au total   ·   Appui long sur OK pour retirer un favori',
      col_fav_total_many: '{n} favoris au total   ·   Appui long sur OK pour retirer un favori',
      col_no_fav_live: 'Aucune chaîne en favori',
      col_no_fav_movie: 'Aucun film en favori',
      col_no_fav_series: 'Aucune série en favori',
      col_fav_empty_help: 'Dans Direct, Films ou Séries, faites un appui long sur OK\nou utilisez le bouton « Ajouter aux favoris » d\'une fiche.',
      col_clear_live: 'Vider les chaînes',
      col_clear_movie: 'Vider les films',
      col_clear_series: 'Vider les séries',
      col_pv_hint: 'OK : aperçu · OK 2 fois : plein écran',
      col_pv_loading: 'Chargement de la chaîne…',
      col_pv_error: 'Impossible de lire cette chaîne.',
      col_pick_channel: 'Choisissez une chaîne pour voir son programme.',
      col_epg_loading: 'Chargement du programme…',
      col_epg_none: 'Programme indisponible pour cette chaîne',
      col_live_badge: 'DIRECT',
      col_all: 'Tout', col_live_now: '● En direct', col_film: 'Film', col_serie: 'Série',
      col_nres_one: '1 résultat', col_nres: '{n} résultats', col_sec_mv: 'Films et séries',
      col_f_ok: 'Ouvrir le clavier / regarder', col_f_rows: 'Passer d\'une rangée à l\'autre', col_f_long: 'Ajouter aux favoris', col_f_back: 'Revenir', col_f_long_key: 'OK long',
      col_recent: 'Recherches récentes', col_recent_rm: 'Retirée des recherches récentes', col_tips: 'Astuces',
      col_tip1_t: 'Chaînes, films et séries', col_tip1_d: 'Une seule recherche couvre tout : les résultats sont rangés par type.',
      col_tip2_t: '2 lettres suffisent', col_tip2_d: 'Les accents et les majuscules ne comptent pas : « soeur » trouve « Sœurs ».',
      col_tip3_t: 'Gardez vos trouvailles', col_tip3_d: 'Appui long sur OK sur un résultat pour l\'ajouter aux favoris. Appui long sur une recherche récente pour la retirer.'
    },
    en: {
      col_fav_title: 'Favorites',
      col_search_title: 'Search',
      col_live: 'Channels',
      col_movies: 'Movies',
      col_series: 'Series',
      col_search_ph: 'Search for a channel, a movie, a series…',
      col_clear: 'Clear',
      col_clear_q: 'Remove the {n} favorites from “{kind}”?',
      col_cleared: '“{kind}” favorites cleared',
      col_nothing_clear: 'No favorites to remove here.',
      col_count: '{n} favorite(s)',
      col_fav_help: 'OK: open · Long press: remove from favorites',
      col_search_min: 'Type at least 2 letters',
      col_results: '{n} result(s)',
      col_capped: '(first {n})',
      col_search_help: 'OK: open · Long press: add to / remove from favorites',
      col_fav_empty: 'No favorites here yet',
      col_fav_empty_hint: 'Hold OK on a channel, a movie or a series to add it to your favorites.',
      col_no_result: 'No results',
      col_no_result_hint: 'Try another word, or look in the other tabs.',
      col_type_hint: 'Go to the search field and press OK to open the keyboard.',
      col_no_source: 'No playlist is set up.',
      col_erase: 'Clear',
      col_results_for: 'Results for “{q}”',
      col_fav_total_one: '{n} favorite in total   ·   Long press OK to remove a favorite',
      col_fav_total_many: '{n} favorites in total   ·   Long press OK to remove a favorite',
      col_no_fav_live: 'No favorite channels',
      col_no_fav_movie: 'No favorite movies',
      col_no_fav_series: 'No favorite series',
      col_fav_empty_help: 'In Live, Movies or Series, long press OK\nor use the “Add to favorites” button on a detail page.',
      col_clear_live: 'Clear channels',
      col_clear_movie: 'Clear movies',
      col_clear_series: 'Clear series',
      col_pv_hint: 'OK: preview · OK twice: full screen',
      col_pv_loading: 'Loading channel…',
      col_pv_error: 'This channel cannot be played.',
      col_pick_channel: 'Pick a channel to see its programme.',
      col_epg_loading: 'Loading programme guide…',
      col_epg_none: 'No programme guide for this channel',
      col_live_badge: 'LIVE',
      col_all: 'All', col_live_now: '● Live', col_film: 'Movie', col_serie: 'Series',
      col_nres_one: '1 result', col_nres: '{n} results', col_sec_mv: 'Movies and series',
      col_f_ok: 'Open the keyboard / watch', col_f_rows: 'Move between rows', col_f_long: 'Add to favorites', col_f_back: 'Go back', col_f_long_key: 'Long OK',
      col_recent: 'Recent searches', col_recent_rm: 'Removed from recent searches', col_tips: 'Tips',
      col_tip1_t: 'Channels, movies and series', col_tip1_d: 'One search covers everything: results are grouped by type.',
      col_tip2_t: '2 letters are enough', col_tip2_d: 'Accents and capitals don\'t matter: “soeur” finds “Sœurs”.',
      col_tip3_t: 'Keep your finds', col_tip3_d: 'Long press OK on a result to add it to your favorites. Long press a recent search to remove it.'
    }
  });

  var KINDS = [
    { kind: 'live', icon: '📺', label: 'col_live' },
    { kind: 'movie', icon: '🎬', label: 'col_movies' },
    { kind: 'series', icon: '🎞', label: 'col_series' }
  ];
  var MAX = 500, MIN = 2;
  var CONTENT_H = 780;            // 1080 - 276 (haut) - 24 (bas)

  function kindLabel(kind) {
    for (var i = 0; i < KINDS.length; i++) if (KINDS[i].kind === kind) return T(KINDS[i].label);
    return kind;
  }

  function injectCss() {
    if (document.getElementById('css-collection')) return;
    var s = document.createElement('style');
    s.id = 'css-collection';
    s.textContent = [
      '.col-screen { position: absolute; left: 0; top: 0; right: 0; bottom: 0; background: var(--bg); }',
      '.col-bar { position: absolute; left: 150px; right: 40px; top: 132px; height: 84px; display: flex; align-items: center; }',
      '.col-bar > * { margin-right: 20px; }',
      '.col-bar > *:last-child { margin-right: 0; }',
      '.col-bar .col-spacer { flex: 1; }',
      '.col-bar .col-input { width: 640px; flex: 0 0 640px; margin-left: 16px; }',
      '.col-help { position: absolute; left: 154px; right: 40px; top: 232px; font-size: 26px; color: var(--muted); white-space: pre; overflow: hidden; text-overflow: ellipsis; }',
      '.col-content { position: absolute; left: 150px; right: 40px; top: 276px; bottom: 24px; }',
      '.col-listwrap { position: absolute; left: 0; top: 0; right: 0; bottom: 0; padding: 10px; }',
      '.col-empty { position: absolute; left: 0; top: 0; right: 0; bottom: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 40px; }',
      '.col-empty-ic { font-size: 128px; line-height: 1; color: var(--accent); margin-bottom: 20px; }',
      '.col-empty-t { font-size: 44px; font-weight: 800; color: #fff; margin-bottom: 20px; }',
      '.col-empty-s { font-size: 30px; color: var(--muted); max-width: 1100px; line-height: 1.5; }',
      /* ---- Recherche comme Android : champ avec loupe + « Effacer », chaînes à gauche, aperçu et programme à droite ---- */
      '.col-screen.col-search { background: transparent !important; }',
      '.col-bg { position: absolute; left: 0; top: 0; right: 0; bottom: 0; background: #0a0412; }',
      '.col-search .header { position: relative; }',
      '.col-search .col-empty-ic { display: none; }',
      '.col-search .col-empty-t { font-size: 44px; margin-bottom: 18px; }',
      '.col-search .col-empty-s { font-size: 30px; white-space: pre-line; }',
      
      '.col-search .col-bar .col-input { flex: 1; width: auto; min-width: 0; height: 92px; font-size: 36px; font-weight: 600; padding-left: 84px; border-radius: 28px; border-width: 3px; ' +
        'background: #1a1024 url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27%3E%3Ccircle cx=%2710%27 cy=%2710%27 r=%276.5%27 fill=%27none%27 stroke=%27%23e2b85a%27 stroke-width=%272.4%27/%3E%3Cpath d=%27M15 15l6 6%27 stroke=%27%23e2b85a%27 stroke-width=%272.8%27 stroke-linecap=%27round%27/%3E%3C/svg%3E") 26px center / 40px no-repeat; }',
      '.col-search .col-bar .col-input.focused { border-color: var(--accent); background-color: var(--focus-bg); }',
      '.col-search .col-bar .col-input::placeholder { color: var(--muted); font-weight: 400; font-size: 32px; }',
      
      '.col-search .col-help { font-size: 26px; top: 238px; }',
      '.col-search .col-content { top: 300px; }',
      '.col-search .col-split { right: auto; width: 760px; padding: 0; }',
      '.col-search .col-split .row-item { height: 88px; }',
      '.col-search .col-split .row-item > div > .ellipsis { font-size: 30px; }',
      '.col-search .col-split .row-item .ctag { font-size: 18px; padding: 4px 8px; border-radius: 6px; vertical-align: 4px; margin-right: 16px; }',
      '.col-pv { position: absolute; left: 784px; top: 0; width: 946px; height: 400px; background: #000; border: 2px solid #2a1a40; border-radius: 22px; overflow: hidden; }',
      '.col-pv.playing { background: transparent; border-color: var(--accent); }',
      '.col-pv .pv-hint { position: absolute; left: 0; top: 0; right: 0; bottom: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; color: var(--muted); font-size: 28px; }',
      '.col-pv .pv-hint .pv-play { width: 96px; height: 96px; border-radius: 50%; border: 6px solid var(--accent); background: #1a0b2e; color: var(--accent); font-size: 44px; display: flex; align-items: center; justify-content: center; margin-bottom: 26px; padding-left: 8px; box-sizing: border-box; }',
      '.col-pv.playing .pv-hint, .col-pv.err .pv-hint { display: none; }',
      '.col-pv .pv-state { position: absolute; left: 50%; top: 50%; -webkit-transform: translate(-50%,-50%); transform: translate(-50%,-50%); background: rgba(11,6,18,.85); border-radius: 14px; padding: 14px 26px; font-size: 26px; display: none; white-space: nowrap; }',
      '.col-pv .pv-state.on { display: block; }',
      '.col-pv.err .pv-state { color: var(--danger); }',
      '.col-pv .pv-tag { position: absolute; left: 0; right: 0; bottom: 0; padding: 14px 22px; font-size: 26px; font-weight: 800; background: linear-gradient(180deg, transparent, rgba(0,0,0,.85)); display: none; }',
      '.col-pv.playing .pv-tag { display: block; }',
      '.col-pv.playing:before { content: attr(data-live); position: absolute; left: 18px; top: 18px; z-index: 2; padding: 4px 16px; border-radius: 8px; background: linear-gradient(180deg, #f8e7b0, #e2b85a 50%, #b07a22); color: var(--on-accent); font-size: 22px; font-weight: 800; }',
      '.col-progwrap { position: absolute; left: 784px; top: 420px; width: 946px; bottom: 0; border: 2px solid #2a1a40; border-radius: 22px; overflow: hidden; background: #120a1c; }',
      '.col-progwrap .lv-prog { position: absolute; left: 0; top: 0; width: auto; right: 0; bottom: 0; height: auto; }',
      '.col-progwrap .lv-info { margin-top: 4px; }',
      /* grille des films / séries : 6 colonnes comme Android */
      '#stage .col-search .poster { width: 266px; }',
      '#stage .col-search .poster .img { height: 398px; }',
      '#stage .col-search .poster .title { height: 104px; padding-top: 20px; font-size: 24px; }',
      /* ---- Recherche premium (maquette validée) : grande barre dorée, filtres en pastilles, résultats rangés par type ---- */
      '.col-s2 .col-bg { background: radial-gradient(1200px 700px at 75% -10%, rgba(139,92,199,.20), transparent 60%), #0b0612; }',
      '.col-s2 .srch-top { position: absolute; left: 150px; right: 50px; top: 136px; height: 104px; display: flex; align-items: center; }',
      '.col-s2 .srch-top .col-input { flex: 1; width: auto; min-width: 0; height: 104px; font-size: 42px; font-weight: 700; padding-left: 112px; padding-right: 300px; border-radius: 28px; border: 2px solid rgba(226,184,90,.55); color: #f6eedd; ' +
        'background: linear-gradient(120deg, #2a1745, #1a1029 60%, #24163a); }',
      '.col-s2 .srch-top .col-input.focused { border-color: #e2b85a; box-shadow: 0 0 0 8px rgba(226,184,90,.10), 0 24px 60px rgba(0,0,0,.5); }',
      '.col-s2 .srch-top .col-input::placeholder { color: #8f7fa3; font-weight: 500; font-size: 34px; }',
      '.col-s2 .srch-mg { position: absolute; left: 26px; top: 23px; width: 58px; height: 58px; border-radius: 50%; pointer-events: none; ' +
        'background: url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27%3E%3Ccircle cx=%2710%27 cy=%2710%27 r=%276%27 fill=%27none%27 stroke=%27%231a0f05%27 stroke-width=%272.4%27/%3E%3Cpath d=%27M14.5 14.5l5 5%27 stroke=%27%231a0f05%27 stroke-width=%272.8%27 stroke-linecap=%27round%27/%3E%3C/svg%3E") center / 30px no-repeat, radial-gradient(circle at 30% 30%, #f6d98d, #b07a22); }',
      '.col-s2 .srch-n { position: absolute; right: 40px; top: 0; height: 104px; line-height: 104px; font-size: 24px; color: #b9a9c9; pointer-events: none; white-space: nowrap; }',
      '.col-s2 .srch-top .btn { margin-left: 18px; }',
      '.col-s2 .srch-top.has-clear .srch-n { right: 250px; }',
      '.col-s2 .col-bar { top: 262px; height: 72px; left: 150px; }',
      '.col-s2 .col-bar .tab { border-radius: 40px; padding: 10px 26px; background: #1a1029; border: 2px solid transparent; font-size: 26px; font-weight: 700; height: auto; }',
      '.col-s2 .col-bar .tab .count { margin-left: 14px; font-size: 21px; padding: 2px 12px; border-radius: 20px; background: #231536; color: #e2b85a; }',
      '.col-s2 .col-bar .tab.selected { background: rgba(226,184,90,.10); border-color: rgba(226,184,90,.5); color: #e2b85a; }',
      '.col-s2 .col-bar .tab.selected .count { background: #e2b85a; color: #1a0f05; }',
      '.col-s2 .col-bar .tab.focused { background: #e2b85a; color: #1a0f05; border-color: #fff; }',
      '.col-s2 .col-bar .tab.focused .count { background: #1a0f05; color: #e2b85a; }',
      '.col-s2 .col-help { display: none; }',
      '.col-s2 .col-content { top: 350px; bottom: 76px; left: 150px; right: 40px; }',
      '.col-s2 .col-pv { height: 330px; }',
      '.col-s2 .col-progwrap { top: 350px; }',
      '.col-s2 .srch-st { font-size: 21px; letter-spacing: 3px; text-transform: uppercase; color: #e2b85a; font-weight: 800; margin: 6px 0 16px 4px; }',
      '.col-s2 .srch-st span { color: #8f7fa3; letter-spacing: 0; text-transform: none; font-weight: 500; margin-left: 16px; font-size: 20px; }',
      '.col-s2 .srch-row { display: flex; margin-bottom: 30px; }',
      '.col-s2 .srch-ch { width: 324px; flex: 0 0 324px; height: 112px; margin-right: 22px; border-radius: 20px; background: #1a1029; display: flex; align-items: center; padding: 0 20px; border: 3px solid transparent; }',
      '.col-s2 .srch-ch .lg { width: 70px; height: 70px; flex: 0 0 70px; border-radius: 16px; background: linear-gradient(135deg, #3b1a63, #231536); margin-right: 18px; display: flex; align-items: center; justify-content: center; font-weight: 800; color: #e2b85a; font-size: 22px; overflow: hidden; }',
      '.col-s2 .srch-ch .lg img { max-width: 62px; max-height: 62px; }',
      '.col-s2 .srch-ch .tx { flex: 1; min-width: 0; }',
      '.col-s2 .srch-ch .t { font-size: 24px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.col-s2 .srch-ch .s { font-size: 18px; color: #8f7fa3; margin-top: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.col-s2 .srch-ch .s b { color: #5ee39b; font-weight: 600; }',
      '.col-s2 .srch-ch.focused { border-color: #e2b85a; background: linear-gradient(90deg, rgba(226,184,90,.20), rgba(226,184,90,.05)); box-shadow: 0 0 0 6px rgba(226,184,90,.12), 0 18px 40px rgba(0,0,0,.45); -webkit-transform: scale(1.04); transform: scale(1.04); }',
      '.col-s2 .srch-pt { width: 222px; flex: 0 0 222px; margin-right: 24px; }',
      '.col-s2 .srch-pt .im { height: 318px; border-radius: 18px; position: relative; overflow: hidden; border: 3px solid transparent; background: linear-gradient(160deg, #3b1a63, #140a22) center / cover no-repeat; display: flex; align-items: center; justify-content: center; font-size: 54px; font-weight: 800; color: rgba(226,184,90,.5); }',
      '.col-s2 .srch-pt .rt { position: absolute; top: 10px; right: 10px; background: rgba(0,0,0,.65); border: 1px solid #e2b85a; color: #e2b85a; font-size: 17px; font-weight: 800; padding: 2px 9px; border-radius: 8px; }',
      '.col-s2 .srch-pt .fv { position: absolute; top: 10px; left: 10px; color: #e2b85a; font-size: 26px; text-shadow: 0 2px 6px #000; }',
      '.col-s2 .srch-pt .t { font-size: 22px; font-weight: 700; margin-top: 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.col-s2 .srch-pt .s { font-size: 18px; color: #8f7fa3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.col-s2 .srch-pt.focused .im { border-color: #e2b85a; box-shadow: 0 0 0 6px rgba(226,184,90,.14), 0 20px 44px rgba(0,0,0,.55); }',
      '.col-s2 .srch-pt.focused { -webkit-transform: scale(1.05); transform: scale(1.05); }',
      '.col-s2 mark { background: none; color: #e2b85a; }',
      '.col-s2 .srch-rc-row { display: flex; flex-wrap: wrap; margin-bottom: 22px; }',
      '.col-s2 .srch-rc { display: flex; align-items: center; padding: 14px 26px; border-radius: 18px; background: #1a1029; margin: 0 16px 16px 0; font-size: 24px; color: #f6eedd; border: 3px solid transparent; }',
      '.col-s2 .srch-rc i { font-style: normal; color: #8f7fa3; margin-right: 14px; }',
      '.col-s2 .srch-rc.focused { border-color: #e2b85a; background: rgba(226,184,90,.12); }',
      '.col-s2 .srch-tips { display: flex; }',
      '.col-s2 .srch-tc { flex: 1; margin-right: 22px; border-radius: 22px; padding: 26px 30px; background: #1a1029; border: 1px solid rgba(226,184,90,.14); }',
      '.col-s2 .srch-tc:last-child { margin-right: 0; }',
      '.col-s2 .srch-tc .ic { width: 54px; height: 54px; border-radius: 14px; background: #231536; color: #e2b85a; display: flex; align-items: center; justify-content: center; font-size: 26px; font-weight: 700; margin-bottom: 16px; }',
      '.col-s2 .srch-tc .t { font-size: 26px; font-weight: 700; color: #f6eedd; }',
      '.col-s2 .srch-tc .d { font-size: 20px; color: #8f7fa3; margin-top: 6px; line-height: 1.4; }',
      '.col-s2 .srch-foot { position: absolute; left: 120px; right: 0; bottom: 0; height: 70px; display: flex; align-items: center; padding-left: 46px; border-top: 1px solid rgba(226,184,90,.14); background: #08040e; font-size: 21px; color: #b9a9c9; }',
      '.col-s2 .srch-foot > div { margin-right: 44px; white-space: nowrap; }',
      '.col-s2 .srch-foot b { display: inline-block; padding: 3px 12px; border-radius: 8px; background: #231536; color: #f6eedd; margin-right: 10px; font-size: 19px; }'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* Recherches récentes (8 au plus, la plus récente d'abord), gardées sur la télé */
  var RECENT_KEY = 'search_recent';
  function recentList() {
    var a = U.store.get(RECENT_KEY, []);
    return Array.isArray(a) ? a.filter(function (x) { return typeof x === 'string' && x.trim(); }) : [];
  }
  function addRecent(q) {
    q = String(q || '').trim();
    if (q.length < 2) return;
    var k = norm(q), a = recentList().filter(function (x) { return norm(x) !== k; });
    a.unshift(q);
    U.store.set(RECENT_KEY, a.slice(0, 8));
  }
  function removeRecent(q) { U.store.set(RECENT_KEY, recentList().filter(function (x) { return x !== q; })); }

  /** Minuscules sans accents (é → e, œ → oe) pour une recherche tolérante. */
  var ASCII = /^[\x00-\x7f]*$/;
  function norm(s) {
    s = String(s || '').toLowerCase();
    if (ASCII.test(s)) return s;   // la plupart des titres : rien à enlever (bien plus rapide sur 150 000 films)
    try { s = s.normalize('NFD'); } catch (e) { /* très vieux moteur */ }
    return s.replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae');
  }

  // Noms normalisés et noms de catégories, calculés une fois par catalogue
  var cache = {};
  function prep(kind, data) {
    var c = cache[kind];
    if (!c || c.data !== data) {
      var cats = {};
      (data.categories || []).forEach(function (x) { cats[x.id] = x.name; });
      c = cache[kind] = { data: data, names: data.items.map(function (it) { return norm(it.name); }), cats: cats };
    }
    return c;
  }

  function loaded(kind) {
    var c = App.state.catalogs[kind];
    return c && c.data ? c.data : null;
  }

  function favKeyCount(kind) {
    var p = kind + ':', n = 0;
    App.state.favorites.forEach(function (k) { if (String(k).indexOf(p) === 0) n++; });
    return n;
  }

  /** Favoris présents dans le catalogue, dans l'ordre où ils ont été ajoutés. */
  // Index identifiant → titre, une fois par catalogue : les favoris se retrouvent sans parcourir tout le catalogue
  var idx = [];   // { data, m } pour les derniers catalogues vus (chaînes, films, séries)
  function byId(data) {
    for (var j = 0; j < idx.length; j++) if (idx[j].data === data) return idx[j].m;
    var m = {};
    for (var i = 0; i < data.items.length; i++) { var it = data.items[i]; m[App.favKey(it)] = it; }
    idx.unshift({ data: data, m: m });
    if (idx.length > 3) idx.pop();
    return m;
  }
  function favItems(data) {
    var m = byId(data), list = [];
    App.state.favorites.forEach(function (k) { var it = m[k]; if (it) list.push(it); });
    return list;
  }

  function searchItems(kind, data, query) {
    var q = norm(query).trim(), out = [];
    if (q.length < MIN) return out;
    var names = prep(kind, data).names;
    for (var i = 0; i < names.length; i++) {
      if (names[i].indexOf(q) >= 0) {
        if (out.length >= MAX) { out.capped = true; break; }
        out.push(data.items[i]);
      }
    }
    return out;
  }

  function emptyState(text, hint) {
    return el('div.col-empty', null, [
      el('div.col-empty-ic', { text: '♡' }),
      el('div.col-empty-t', { text: text }),
      hint ? el('div.col-empty-s', { text: hint }) : null
    ]);
  }

  /* ------------------------------------------------------------------ Écran (favoris | recherche) */
  function make(mode) {
    var isFav = mode === 'favorites';
    var S = null;

    function connected() { return S && S.root && S.root.isConnected; }

    function queryOk() { return norm(S.query).trim().length >= MIN; }

    function results(kind, data) {
      if (!S.results[kind]) S.results[kind] = searchItems(kind, data, S.query);
      return S.results[kind];
    }

    function itemsFor(kind, data) { return isFav ? favItems(data) : results(kind, data); }

    function totalCount() {
      var n = 0, capped = false;
      for (var i = 0; i < KINDS.length; i++) {
        var d = loaded(KINDS[i].kind);
        if (!d) return null;
        var r = results(KINDS[i].kind, d); n += r.length; if (r.capped) capped = true;
      }
      return { n: n, capped: capped };
    }

    function updateCounts() {
      if (!isFav) {
        var all = S.tabs.all && S.tabs.all.querySelector('.count'), tc = queryOk() ? totalCount() : null;
        if (all) all.textContent = !queryOk() ? '–' : tc ? (tc.capped ? tc.n + '+' : String(tc.n)) : '…';
        if (S.countEl) S.countEl.textContent = !queryOk() ? '' : tc ? (tc.n === 1 ? T('col_nres_one') : T('col_nres', { n: (tc.capped ? tc.n + '+' : tc.n) })) : '';
      }
      KINDS.forEach(function (k) {
        var tab = S.tabs[k.kind], span = tab && tab.querySelector('.count');
        if (!span) return;
        var data = loaded(k.kind), txt;
        if (isFav) txt = String(data ? favItems(data).length : favKeyCount(k.kind));
        else if (!queryOk()) txt = '–';
        else if (data) { var r = results(k.kind, data); txt = r.capped ? MAX + '+' : String(r.length); }
        else txt = '…';
        span.textContent = txt;
      });
    }

    function updateHelp() {
      var data = loaded(S.kind), parts = [];
      if (isFav) {
        // Comme Android : total de tous les favoris (chaînes, films, séries)
        var total = favKeyCount('live') + favKeyCount('movie') + favKeyCount('series');
        parts.push(T(total > 1 ? 'col_fav_total_many' : 'col_fav_total_one', { n: total }));
      } else if (!queryOk()) {
        parts.push(T('col_search_min'));
      } else if (!data) {
        parts.push(T('loading'));
      } else {
        // Comme Android : « Résultats pour « france » »
        parts.push(T('col_results_for', { q: String(S.query).trim() }) + (S.items.capped ? ' ' + T('col_capped', { n: MAX }) : ''));
      }
      S.help.textContent = parts.join('  ·  ');
    }

    function onLong(item, i) {
      App.toggleFav(item);
      if (isFav) {
        var data = loaded(S.kind);
        S.items = data ? favItems(data) : [];
        if (!S.items.length) {                    // plus rien : message « Aucune … en favori » (comme Android)
          var wasList = Nav.current === S.list;
          renderContent();
          if (wasList) Nav.focus(S.tabs[S.kind]);
        } else if (S.kind === 'live') S.list.setItems(S.items, true);
        else { S.list.setItems(S.items); S.list.setIndex(Math.min(i, S.items.length - 1)); }
        updateFavClear();
      } else {
        S.list.redraw();
      }
      updateCounts();
      updateHelp();
    }

    /** Favoris : bouton « Vider les chaînes / films / séries » seulement s'il y a quelque chose à vider */
    function updateFavClear() {
      if (!isFav || !S.favClear) return;
      var show = favKeyCount(S.kind) > 0;
      S.favClear.querySelector('.t').textContent = T('col_clear_' + S.kind);
      S.favClear.style.display = show ? '' : 'none';
      S.favClear.classList.toggle('focusable', show);
    }

    function emptyFn() {
      return isFav ? emptyState(T('col_no_fav_' + S.kind), T('col_fav_empty_help'))
        : emptyState(T('col_no_result'), T('col_no_result_hint'));
    }

    /* ---------------- Recherche de chaînes : aperçu et programme (comme l'écran Direct) */
    var PV_PAGE = isFav ? { x: 150 + 784, y: 300, w: 946, h: 400 } : { x: 150 + 784, y: 350, w: 946, h: 330 };   // position de l'aperçu à l'écran
    var LIST_H = isFav ? CONTENT_H - 24 : 640;
    var TABS = isFav ? KINDS : [{ kind: 'all', icon: '', label: 'col_all' }].concat(KINDS);

    function setPv(text) {
      if (!S.pvState) return;
      S.pvState.textContent = text || '';
      S.pvState.classList.toggle('on', !!text);
    }

    function startPreview(ch, i) {
      S.pv = ch; S.pvErr = false;
      S.list.selectedId = ch.id;
      S.list.redraw();
      S.pvTag.textContent = (i + 1) + '  ' + U.splitTitle(ch.name).title;
      S.pvBox.classList.remove('err');
      S.pvBox.classList.add('playing');
      setPv(T('col_pv_loading'));
      Player.setRect(PV_PAGE);
      UI.videoHole(S.bg, PV_PAGE);
      Player.play(ch.url, {
        onState: function (st) {
          if (!connected() || S.pv !== ch) return;
          if (st === 'playing') setPv(null); else if (st === 'buffering') setPv(T('col_pv_loading'));
        },
        onError: function () {
          if (!connected() || S.pv !== ch) return;
          S.pvErr = true;
          UI.videoHole(S.bg, null);
          S.pvBox.classList.remove('playing');
          S.pvBox.classList.add('err');
          setPv(T('col_pv_error'));
        }
      }, { live: true });
    }

    function stopPreview() {
      if (!S) return;
      if (S.pv) { Player.stop(); Player.setRect(null); }
      if (S.bg) UI.videoHole(S.bg, null);
      S.pv = null; S.pvErr = false;
    }

    function channelFocused(ch) {
      if (!ch) return;
      renderProg(ch);
      clearTimeout(S.epgTimer);
      S.epgTimer = setTimeout(function () {       // pas de requête pour chaque chaîne survolée rapidement
        if (!connected()) return;
        App.epg(ch).then(function () { if (connected() && S.progCh === ch) renderProg(ch); });
      }, 350);
    }

    function renderProg(ch) {
      var box = S.prog;
      if (!box) return;
      S.progCh = ch;
      box.innerHTML = '';
      if (!ch) { box.appendChild(el('div.lv-info', { text: T('col_pick_channel') })); return; }
      var idx = S.items.indexOf(ch);
      box.appendChild(el('div.lv-ch', null, [
        idx >= 0 ? el('span.lv-medal', { text: String(idx + 1) }) : null,
        el('div.lv-chname.ellipsis', { text: U.splitTitle(ch.name).title }),
        App.isFav(ch) ? el('span.accent', { text: '★', style: { fontSize: '30px' } }) : null
      ]));
      var e = App.state.epg[ch.id], list = e ? e.list : null;
      if (!list) { box.appendChild(el('div.lv-info', { text: T('col_epg_loading') })); return; }
      var now = Date.now(), ci = -1, i;
      for (i = 0; i < list.length; i++) if (list[i].start <= now && now < list[i].end) { ci = i; break; }
      var next = [];
      for (i = 0; i < list.length && next.length < 1; i++) if (i !== ci && list[i].start >= now) next.push(list[i]);
      if (ci < 0 && !next.length) { box.appendChild(el('div.lv-info', { text: T('col_epg_none') })); return; }
      if (ci >= 0) {
        var p = list[ci], pct = p.end > p.start ? Math.max(0, Math.min(100, (now - p.start) * 100 / (p.end - p.start))) : 0;
        box.appendChild(el('div.lv-cur', null, [
          el('div.lv-ctop', null, [el('div.lv-ptitle.ellipsis', { text: p.title || '—' }), el('span.lv-ptime', { text: U.hhmm(p.start) + ' – ' + U.hhmm(p.end) })]),
          el('div.progress', null, [el('div', { style: { width: pct.toFixed(1) + '%' } })])
        ]));
      }
      next.forEach(function (n) {
        box.appendChild(el('div.lv-nextrow', null, [
          el('span.ellipsis', { text: n.title || '—', style: { flex: '1', minWidth: '0' } }),
          el('span.lv-h', { text: U.hhmm(n.start) + ' – ' + U.hhmm(n.end) })
        ]));
      });
    }

    function updateClear() {
      if (!S.clearBtn) return;
      var show = !!S.query;
      S.clearBtn.style.display = show ? '' : 'none';
      if (S.top) S.top.classList.toggle('has-clear', show);
      S.clearBtn.classList.toggle('focusable', show);
    }

    function renderContent() {
      var hadFocus = S.list && Nav.current === S.list;
      stopPreview();
      clearTimeout(S.epgTimer);
      S.prog = null; S.pvBox = null;
      var tok = S.token = {};
      var content = S.content;
      content.innerHTML = '';
      if (S.list && Nav.unregister) Nav.unregister(S.list);   // l'ancienne liste de résultats est libérée
      S.list = null;
      S.items = [];

      if (!isFav && !queryOk()) {
        renderHome();
        updateHelp();
        if (hadFocus) Nav.focus(S.input);
        return;
      }

      if (S.kind === 'all') { renderAll(hadFocus, tok); return; }
      var kind = S.kind, data = loaded(kind);
      if (!data) {
        updateHelp();
        if (!App.state.provider) { content.appendChild(UI.message(T('col_no_source'))); return; }
        content.appendChild(window.LPLoader(T('loading'), 'search'));
        if (hadFocus) Nav.focus(S.tabs[kind]);
        var p;
        try { p = App.catalog(kind); } catch (e) { p = Promise.reject(e); }
        p.then(function () {
          if (tok !== S.token || !connected()) return;
          updateCounts();
          renderContent();
        }, function (e) {
          if (tok !== S.token || !connected()) return;
          content.innerHTML = '';
          content.appendChild(UI.message(Net.friendly(e), 'danger'));
          updateHelp();
        });
        return;
      }

      var items = S.items = itemsFor(kind, data);
      var idx = S.restoreIndex || 0;
      S.restoreIndex = 0;
      updateFavClear();
      if (isFav && !items.length) {               // comme Android : grand message centré
        content.appendChild(emptyFn());
        updateHelp();
        if (hadFocus) Nav.focus(S.tabs[kind]);
        return;
      }
      if (kind === 'live') {
        // Comme Android : chaînes à gauche, aperçu vidéo et programme de la chaîne survolée à droite
        if (window.LPLive) LPLive.css();
        var lw = el('div.panel.col-listwrap.col-split');
        content.appendChild(lw);
        S.list = new UI.VList({
          height: LIST_H, rowH: 104, items: items, index: idx,
          idOf: function (c) { return c.id; },
          render: function (it, i, st) { return UI.channelRow(it, i, st, { fav: App.isFav(it) }); },
          onFocus: function (it) { channelFocused(it); },
          onSelect: function (it, i) {
            if (S.pv && S.pv.id === it.id && Player.state !== 'idle' && !S.pvErr) App.go('playback', { list: S.items.map(function (c) { return { title: U.splitTitle(c.name).title, url: c.url, logo: c.logo, item: c }; }), index: i, live: true });
            else startPreview(it, i);
          },
          onLong: onLong,
          empty: emptyFn
        });
        lw.appendChild(S.list.el);
        S.pvState = el('div.pv-state');
        S.pvTag = el('div.pv-tag.ellipsis');
        S.pvBox = el('div.col-pv', { 'data-live': T('col_live_badge') }, [
          el('div.pv-hint', null, [el('div.pv-play', { text: '▶' }), el('div', { text: T('col_pv_hint') })]),
          S.pvTag, S.pvState
        ]);
        content.appendChild(S.pvBox);
        S.prog = el('div.lv-prog');
        content.appendChild(el('div.col-progwrap.lv-screen', null, [S.prog]));
        renderProg(null);                         // comme Android : programme affiché quand une chaîne est survolée
        updateHelp();
        if (hadFocus) Nav.focus(items.length ? S.list : S.tabs[kind]);
        return;
      }
      {
        S.list = new UI.VGrid({
          width: 1740, height: LIST_H, cols: 6, cellW: 290, cellH: 540, items: items,   // 6 colonnes comme Android
          render: function (it, i, st) { return UI.poster(it, st, App.isFav(it)); },
          onSelect: function (it) { App.go('sheet', { item: it }); },
          onLong: onLong,
          empty: emptyFn
        });
        content.appendChild(S.list.el);
        if (idx) S.list.setIndex(idx);
      }
      updateHelp();
      if (hadFocus) Nav.focus(items.length ? S.list : S.tabs[kind]);
    }

    /** Titre avec les lettres trouvées en or. */
    function hl(name) {
      var title = U.splitTitle(name).title || name || '', q = String(S.query).trim();
      var i = title.toLowerCase().indexOf(q.toLowerCase());
      if (!q || i < 0) return [document.createTextNode(title)];
      return [document.createTextNode(title.slice(0, i)), el('mark', { text: title.slice(i, i + q.length) }), document.createTextNode(title.slice(i + q.length))];
    }

    /** Les titres qui commencent par le mot cherché d'abord. */
    function ranked(list) {
      var q = norm(S.query).trim(), a = [], b = [];
      list.forEach(function (it) { (norm(U.splitTitle(it.name).title).indexOf(q) === 0 ? a : b).push(it); });
      return a.concat(b);
    }

    /** Recherche vide : recherches récentes (OK = relancer, appui long = retirer) et astuces. */
    function renderHome() {
      var box = el('div.srch-home'), rec = recentList();
      if (rec.length) {
        var row = el('div.srch-rc-row');
        rec.forEach(function (q) {
          var c = el('div.srch-rc.focusable', null, [el('i', { text: '↺' }), document.createTextNode(q)]);
          c.addEventListener('select', function () {
            clearTimeout(S.timer);
            S.input.value = q;
            setQuery(q);
            var f = S.content.querySelector('.focusable');
            Nav.focus(f || S.input);
          });
          c.addEventListener('longselect', function () {
            removeRecent(q);
            UI.toast(T('col_recent_rm'), 1500);
            var next = c.nextSibling || c.previousSibling;
            if (next) { c.parentNode.removeChild(c); Nav.focus(next); } else { renderContent(); Nav.focus(S.input); }
          });
          row.appendChild(c);
        });
        box.appendChild(el('div.srch-st', { text: T('col_recent') }));
        box.appendChild(row);
      }
      var tips = el('div.srch-tips');
      // pas d'émoji : les vieilles télés n'en ont pas toutes
      [['TV', 1], ['Aa', 2], ['★', 3]].forEach(function (t) {
        tips.appendChild(el('div.srch-tc', null, [el('div.ic', { text: t[0] }), el('div.t', { text: T('col_tip' + t[1] + '_t') }), el('div.d', { text: T('col_tip' + t[1] + '_d') })]));
      });
      box.appendChild(el('div.srch-st', { text: T('col_tips') }));
      box.appendChild(tips);
      S.content.appendChild(box);
    }

    /** Âge conseillé sur les affiches (numéro TMDB de la liste ; relais du serveur, jamais le fournisseur), une affiche après l'autre. */
    function fillAges(list, tok) {
      var A = window.LPAudience;
      if (!A || !A.byTmdb) return;
      (function next(i) {
        if (i >= list.length || tok !== S.token || !connected()) return;
        var it = list[i].it, badge = list[i].badge;
        A.byTmdb(it.tmdb, it.kind === 'series').then(function (age) {
          if (tok !== S.token) return;
          if (age != null) { badge.textContent = age <= 0 ? 'TP' : age + '+'; badge.style.display = ''; }
          next(i + 1);
        });
      })(0);
    }

    /** Onglet « Tout » : chaînes en cartes, puis films et séries en affiches. */
    function renderAll(hadFocus, tok) {
      var content = S.content, missing = null;
      for (var i = 0; i < KINDS.length; i++) if (!loaded(KINDS[i].kind)) { missing = KINDS[i].kind; break; }
      if (missing) {
        updateHelp();
        if (!App.state.provider) { content.appendChild(UI.message(T('col_no_source'))); return; }
        content.appendChild(window.LPLoader(T('loading'), 'search'));
        var p;
        try { p = App.catalog(missing); } catch (e) { p = Promise.reject(e); }
        p.then(function () {
          if (tok !== S.token || !connected()) return;
          updateCounts(); renderContent();
        }, function (e) {
          if (tok !== S.token || !connected()) return;
          content.innerHTML = '';
          content.appendChild(UI.message(Net.friendly(e), 'danger'));
        });
        return;
      }
      var live = ranked(results('live', loaded('live'))), mov = results('movie', loaded('movie')), ser = results('series', loaded('series'));
      var vod = ranked(mov.concat(ser));
      updateCounts();
      if (!live.length && !vod.length) { content.appendChild(emptyFn()); if (hadFocus) Nav.focus(S.tabs.all); return; }
      var box = el('div');
      var first = null;
      function sec(label, n) { return el('div.srch-st', null, [document.createTextNode(label), el('span', { text: n === 1 ? T('col_nres_one') : T('col_nres', { n: n }) })]); }
      if (live.length) {
        var lcat = prep('live', loaded('live')).cats, row = el('div.srch-row');
        live.slice(0, 5).forEach(function (ch, i) {
          var t = U.splitTitle(ch.name).title || '?';
          var card = el('div.srch-ch.focusable', null, [
            el('div.lg', null, [ch.logo ? el('img', { src: ch.logo, onerror: function () { this.remove(); } }) : t.slice(0, 2).toUpperCase()]),
            el('div.tx', null, [el('div.t', null, hl(ch.name)), el('div.s', null, [el('b', { text: T('col_live_now') }), document.createTextNode(lcat[ch.cat] ? ' · ' + lcat[ch.cat] : '')])])
          ]);
          card.addEventListener('select', function () {
            App.go('playback', { list: live.map(function (c) { return { title: U.splitTitle(c.name).title, url: c.url, logo: c.logo, item: c }; }), index: i, live: true });
          });
          card.addEventListener('longselect', function () { App.toggleFav(ch); UI.toast(App.isFav(ch) ? '★' : '☆', 1200); });
          row.appendChild(card);
          if (!first) first = card;
        });
        box.appendChild(sec(T('col_live'), live.length));
        box.appendChild(row);
      }
      if (vod.length) {
        var prow = el('div.srch-row'), mc = prep('movie', loaded('movie')).cats, sc = prep('series', loaded('series')).cats, ages = [];
        vod.slice(0, 7).forEach(function (it) {
          var fav = el('span.fv', { text: App.isFav(it) ? '♥' : '' });
          var badge = el('span.rt', { style: { display: 'none' } });   // âge conseillé, affiché dès qu'il est connu
          if (it.tmdb) ages.push({ it: it, badge: badge });
          var im = el('div.im', it.logo ? { style: { backgroundImage: 'url("' + it.logo.replace(/"/g, '%22') + '"), linear-gradient(160deg, #3b1a63, #140a22)' } } : { text: (U.splitTitle(it.name).title || '?').slice(0, 2).toUpperCase() }, [
            badge, fav
          ]);
          var cat = (it.kind === 'series' ? sc : mc)[it.cat];
          var card = el('div.srch-pt.focusable', null, [im, el('div.t', null, hl(it.name)),
            el('div.s', { text: T(it.kind === 'series' ? 'col_serie' : 'col_film') + (cat ? ' · ' + cat : '') })]);
          card.addEventListener('select', function () { App.go('sheet', { item: it }); });
          card.addEventListener('longselect', function () { App.toggleFav(it); fav.textContent = App.isFav(it) ? '♥' : ''; });
          prow.appendChild(card);
          if (!first) first = card;
        });
        box.appendChild(sec(T('col_sec_mv'), vod.length));
        box.appendChild(prow);
        fillAges(ages, tok);
      }
      content.appendChild(box);
      if (hadFocus && first) Nav.focus(first._zone || first);
    }

    function selectKind(kind) {
      if (kind === S.kind) {
        if (S.list && S.items.length) Nav.focus(S.list);   // OK sur l'onglet déjà choisi : aller au contenu
        return;
      }
      S.kind = kind;
      TABS.forEach(function (k) { S.tabs[k.kind].classList.toggle('selected', k.kind === kind); });
      S.restoreIndex = 0;
      renderContent();
    }

    function setQuery(q) {
      if (q === S.query) return;
      S.query = q;
      S.results = {};
      updateClear();
      updateCounts();
      renderContent();
    }

    function askClear() {
      var kind = S.kind, n = favKeyCount(kind);
      if (!n) { UI.toast(T('col_nothing_clear'), 2500); return; }
      var label = kindLabel(kind);
      UI.confirm(T('col_clear_q', { n: n, kind: label }), T('col_clear'), function () {
        var p = kind + ':', fav = App.state.favorites;
        for (var i = fav.length - 1; i >= 0; i--) if (String(fav[i]).indexOf(p) === 0) fav.splice(i, 1);
        App.saveFavorites();
        UI.toast(T('col_cleared', { kind: label }), 2500);
        if (!connected()) return;
        updateCounts();
        renderContent();
      });
    }

    return {
      render: function (params, entry) {
        injectCss();
        var r = (entry && entry.restore) || {};
        S = { kind: r.kind || params.kind || (isFav ? 'live' : 'all'), query: r.query || '', restoreIndex: r.index || 0, focusList: !!r.focusList,
          results: {}, items: [], list: null, tabs: {}, timer: null, token: null, input: null };
        if (!(S.kind === 'live' || S.kind === 'movie' || S.kind === 'series' || (!isFav && S.kind === 'all'))) S.kind = isFav ? 'live' : 'all';

        var root = S.root = el('div.col-screen');
        // Fond dans un calque à part, percé à l'endroit de l'aperçu (sinon la vidéo de la télé est cachée).
        // Favoris et Recherche partagent la même mise en page (comme sur Android).
        root.classList.add('col-search');
        S.bg = el('div.col-bg');
        root.appendChild(S.bg);
        root.appendChild(UI.header(T(isFav ? 'col_fav_title' : 'col_search_title')));
        root.appendChild(window.LPRail(isFav ? 'favorites' : 'search'));
        root.classList.add('lp-dark');
        if (!isFav) root.classList.add('col-s2');

        var bar = el('div.col-bar');
        TABS.forEach(function (k) {
          var t = UI.tab(isFav ? k.icon : null, T(k.label), '…', k.kind === S.kind, function () { selectKind(k.kind); });
          S.tabs[k.kind] = t;
          bar.appendChild(t);
        });

        if (isFav) {
          bar.appendChild(el('div.col-spacer'));
          S.favClear = UI.button(T('col_clear_' + S.kind), '🗑', { onSelect: askClear });
          bar.appendChild(S.favClear);
        } else {
          var input = S.input = el('input.field.focusable.col-input', { type: 'text', placeholder: T('col_search_ph'), autocomplete: 'off', spellcheck: 'false' });
          input.value = S.query;
          input.addEventListener('select', function () { input.focus(); });   // ouvre le clavier de la télé
          input.addEventListener('input', function () {
            clearTimeout(S.timer);
            S.timer = setTimeout(function () { if (connected()) setQuery(input.value); }, 300);
          });
          input.addEventListener('blur', function () {                         // « Terminé » : appliquer tout de suite
            clearTimeout(S.timer);
            if (connected()) setQuery(input.value);
          });
          var top = S.top = el('div.srch-top', null, [input, el('div.srch-mg')]);
          S.countEl = el('div.srch-n');
          top.appendChild(S.countEl);
          S.clearBtn = UI.button(T('col_erase'), '✕', { onSelect: function () {
            clearTimeout(S.timer);
            input.value = '';
            setQuery('');
            Nav.focus(input);
          } });
          top.appendChild(S.clearBtn);
          root.appendChild(top);
          updateClear();
        }
        root.appendChild(bar);
        if (!isFav) {
          var fk = function (k, txt) { return el('div', null, [el('b', { text: k }), document.createTextNode(txt)]); };
          root.appendChild(el('div.srch-foot', null, [fk('OK', T('col_f_ok')), fk('▲ ▼', T('col_f_rows')), fk(T('col_f_long_key'), T('col_f_long')), fk(T('set_k_back_key'), T('col_f_back'))]));
        }

        S.help = el('div.col-help');
        root.appendChild(S.help);
        S.content = el('div.col-content');
        root.appendChild(S.content);

        updateCounts();
        renderContent();
        // Recherche : noms préparés pendant qu'on ouvre le clavier, pour que la 1re recherche réponde vite
        if (!isFav) {
          var s0 = S, kinds = ['movie', 'series', 'live'];
          var warm = function () {
            if (S !== s0 || !kinds.length) return;
            var k = kinds.shift(), d = loaded(k);
            if (d) prep(k, d);
            setTimeout(warm, 150);
          };
          setTimeout(warm, 400);   // après l'affichage de l'écran
        }
        return root;
      },

      firstFocus: function () {
        if (S.focusList && S.list && S.items.length) return S.list;
        return isFav ? S.tabs[S.kind] : S.input;
      },

      saveState: function () {
        if (!isFav && queryOk()) addRecent(S.query);   // on quitte la Recherche vers un résultat : recherche gardée
        return { kind: S.kind, query: S.query, index: S.list ? S.list.index : 0, focusList: !!S.list && Nav.current === S.list };
      },

      leave: function () {
        if (!S) return;
        stopPreview();
        clearTimeout(S.timer);
        clearTimeout(S.epgTimer);
        S.token = null;
        if (S.input && document.activeElement === S.input) {
          S.root = null;                // évite que le « blur » relance une recherche
          S.input.blur();
        }
      }
    };
  }

  App.register('favorites', make('favorites'));
  App.register('search', make('search'));
})();

;
/* Life Player · écran « Réglages » : abonnement, lecture, langue, à propos.
   Compatible télés Samsung 2018 (Chromium 56) : pas de ?. ni ?? ni spread ni async, pas de CSS grid ni de « gap » flex. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      set_title: 'Réglages',
      set_tab_account: 'Abonnement',
      set_nav_account: 'Compte et playlists', set_nav_about: 'À propos et aide', set_nav_terms: 'Conditions d\'utilisation',
      set_sum_pl1: '1 playlist', set_sum_pln: '{n} playlists', set_sum_live: 'Flux {f}', set_sum_fav0: 'Aucun favori', set_sum_fav: '{n} favoris',
      set_sum_version: 'Version {v} · télécommande', set_sum_terms: 'Ce que Life Player fait et ne fait pas',
      set_pl_long: 'Appui long sur OK sur une playlist : la renommer ou la supprimer', set_pl_until: 'abonnement jusqu\'au {d}',
      set_pl_name: 'Nom de la playlist (laissez vide pour afficher l\'adresse)', set_pl_save: 'Enregistrer', set_pl_del: 'Supprimer',
      set_pl_del_q: 'Supprimer la playlist « {n} » de cette télé ?', set_maint: 'Entretien',
      set_f_nav: 'Choisir une rubrique', set_f_enter: 'Entrer dans la rubrique', set_f_ok: 'Valider', set_f_back: 'Revenir', set_f_long: 'Appui long',
      set_tab_playback: 'Lecture',
      set_tab_language: 'Langue',
      set_tab_about: 'À propos',
      set_tab_terms: 'CGU', set_help_terms: 'Les règles d\'utilisation de Life Player · ▲▼ pour lire',
      set_terms_title: 'Conditions générales d\'utilisation', set_terms_updated: 'Dernière mise à jour : 1er décembre 2026',
      set_terms_body: '1. Objet\nLife Player est une application de lecture multimédia. Elle permet de lire des listes de lecture (playlists M3U ou codes Xtream) que l\'utilisateur ajoute lui-même. Les présentes conditions encadrent l\'utilisation de l\'application.\n\n' +
        '2. Aucun contenu fourni\nLife Player ne fournit, ne vend, n\'héberge et ne diffuse aucun contenu : aucune chaîne, aucun film, aucune série. L\'application est livrée sans aucune playlist. Life Player n\'a aucun lien avec les fournisseurs de playlists et ne vérifie pas leur contenu.\n\n' +
        '3. Responsabilité de l\'utilisateur\nL\'utilisateur est seul responsable des playlists et des contenus qu\'il ajoute et regarde avec Life Player. Il s\'engage à n\'utiliser que des contenus qu\'il a le droit de lire, dans le respect des lois de son pays et des droits d\'auteur. Life Player ne peut être tenu responsable d\'une utilisation contraire à la loi.\n\n' +
        '4. Activation et accès\nCertaines fonctions nécessitent l\'activation de l\'appareil sur le site Life Player, à l\'aide de l\'adresse MAC et du code de l\'appareil. L\'accès (période d\'essai, abonnement ou accès à vie) concerne uniquement l\'application, jamais un contenu. Life Player peut suspendre l\'accès en cas d\'abus ou d\'utilisation frauduleuse.\n\n' +
        '5. Données personnelles\nLife Player enregistre sur l\'appareil la playlist, son nom, les favoris et les réglages. Pour l\'activation, l\'adresse MAC, le code de l\'appareil et, si l\'utilisateur l\'envoie depuis le site, la playlist sont conservés par notre service d\'activation. Ces données ne sont ni vendues ni partagées, et servent uniquement au fonctionnement de l\'application. L\'utilisateur peut demander leur suppression à tout moment.\n\n' +
        '6. Disponibilité\nL\'application est fournie « en l\'état ». La qualité et la disponibilité des vidéos dépendent uniquement du fournisseur de la playlist et de la connexion Internet de l\'utilisateur. Life Player ne garantit pas que chaque vidéo pourra être lue.\n\n' +
        '7. Mises à jour\nLife Player peut proposer des mises à jour pour améliorer l\'application ou corriger des problèmes. Les présentes conditions peuvent évoluer ; la version en vigueur est toujours consultable dans les Réglages.\n\n' +
        '8. Logiciels tiers\nLife Player utilise des composants libres et le lecteur vidéo intégré à la télévision. Leurs licences restent applicables.\n\n' +
        '9. Acceptation\nL\'utilisation de Life Player vaut acceptation des présentes conditions. Si vous ne les acceptez pas, n\'utilisez pas l\'application.',
      set_reload: 'Recharger',
      set_reloaded: 'Listes effacées : elles seront rechargées à la prochaine ouverture.',
      set_help_account: 'Votre playlist, son expiration, le rechargement et le changement d\'abonnement',
      set_help_playback: 'Format du flux en direct',
      set_help_language: 'Langue des menus et des textes de l\'appli',
      set_help_about: 'Version de l\'appli, appareil et aide-mémoire de la télécommande',
      set_ok_hint: 'OK : choisir ou modifier', set_reload_lists: 'Recharger les listes',
      set_qr_title: 'Depuis votre téléphone',
      set_playback_footer: 'OK sur un réglage pour changer sa valeur. Le changement s\'applique à la prochaine lecture.',
      set_playlist: 'Playlist', set_rename: 'Renommer la playlist (laissez vide pour afficher l\'adresse)', set_rename_ph: 'Ex. : Salon, Abonnement famille',
      set_type: 'Type',
      set_expiry: 'Expiration de l\'abonnement',
      set_mac: 'Adresse MAC',
      set_code: 'Code de l\'appareil',
      set_access: 'Accès Life Player',
      set_change: 'Changer d\'abonnement',
      set_change_q: 'Changer d\'abonnement ? La playlist actuelle sera retirée de cette télé.',
      set_change_yes: 'Changer',
      set_pl_title: 'Mes playlists', set_pl_help: 'OK sur une playlist pour l\'utiliser. Jusqu\'à {n} playlists sur cette télé.',
      set_pl_current: 'En cours', set_pl_use: 'Utiliser', set_pl_add: 'Ajouter une playlist',
      set_pl_full: 'Nombre maximum atteint : supprimez une playlist pour en ajouter une autre.',
      set_pl_remove: 'Supprimer cette playlist', set_pl_remove_q: 'Supprimer la playlist en cours de cette télé ?', set_pl_remove_yes: 'Supprimer',
      set_qr_text: 'Scannez avec le téléphone pour envoyer votre playlist',
      set_opt_format: 'Format du flux en direct',
      set_opt_format_desc: 'Essayez HLS si certaines chaînes ne se lancent pas ou coupent souvent',
      set_opt_format_note: 'appliqué au prochain chargement des chaînes',
      set_opt_pic: 'Taille de l\'image', set_opt_pic_desc: 'Image entière : rien n\'est coupé · Plein écran : remplit l\'écran, bords coupés · Étirée : remplit l\'écran, image déformée', set_opt_pic_note: 'pour les chaînes, films et séries ; modifiable aussi pendant un film',
      set_saved: '{label} : {value} — {note}',
      set_lang_desc: 'Choisissez la langue de l\'application · Choose the app language',
      set_lang_auto: 'Automatique (langue de la télé)',
      set_lang_current: 'Actuellement : {lang}',
      set_tab_theme: 'Thème', set_help_theme: 'Choisissez l\'apparence de l\'appli, le changement est immédiat.',
      set_theme_gold: 'Noir, violet et or', set_theme_diamond: 'Diamant améthyste', set_theme_blue: 'Noir, bleu électrique et or', set_theme_zellige: 'Mosaïque, bleu royal et or',
      set_theme_colors: 'Couleurs', set_theme_dia: 'Style Diamant', set_theme_dia_short: 'Diamant', set_theme_dia_help: 'Matelassé en pointes de diamant, avec le violet comme avec le bleu.', set_theme_z3d: 'Mosaïque 3D', set_theme_z3d_help: 'Carreaux en relief : émail brillant, biseaux et joints creusés.',
      set_theme_on: 'Activé', set_theme_off: 'Désactivé',
      set_version: 'Version', set_ui_online: 'interface du {v}', set_ui_local: 'interface installée (hors ligne)',
      set_model: 'Modèle de la télé', set_agesrc: 'Âge conseillé', set_agesrc_v: 'TMDB et Wikidata',
      set_keys: 'Télécommande',
      set_k_ok: 'Ouvrir, valider',
      set_k_long_key: 'OK (appui long)',
      set_k_long: 'Ajouter / retirer des favoris',
      set_k_ch: 'Chaîne suivante / précédente',
      set_k_down: 'Pendant un film : audio et sous-titres',
      set_k_back_key: 'Retour',
      set_k_back: 'Revenir à l\'écran précédent',
      set_tab_favorites: 'Favoris',
      set_help_favorites: 'Vos chaînes, films, séries et radios préférés.',
      set_fav_live: 'Chaînes favorites', set_fav_movie: 'Films favoris', set_fav_series: 'Séries favorites', set_fav_radio: 'Radios favorites',
      set_fav_view: 'Voir mes favoris', set_fav_clear: 'Vider les favoris',
      set_fav_clear_q: 'Retirer tous les favoris (chaînes, films, séries et radios) ?', set_fav_clear_yes: 'Vider', set_fav_cleared: 'Favoris vidés',
      set_fav_tip: 'Astuce : un appui long sur OK ajoute ou retire un favori, partout dans l\'appli.'
    },
    en: {
      set_title: 'Settings',
      set_tab_account: 'Subscription',
      set_nav_account: 'Account and playlists', set_nav_about: 'About and help', set_nav_terms: 'Terms of use',
      set_sum_pl1: '1 playlist', set_sum_pln: '{n} playlists', set_sum_live: '{f} stream', set_sum_fav0: 'No favorites', set_sum_fav: '{n} favorites',
      set_sum_version: 'Version {v} · remote control', set_sum_terms: 'What Life Player does and doesn\'t do',
      set_pl_long: 'Long press OK on a playlist: rename or delete it', set_pl_until: 'subscription until {d}',
      set_pl_name: 'Playlist name (leave empty to show its address)', set_pl_save: 'Save', set_pl_del: 'Delete',
      set_pl_del_q: 'Delete the playlist « {n} » from this TV?', set_maint: 'Maintenance',
      set_f_nav: 'Choose a section', set_f_enter: 'Open the section', set_f_ok: 'Confirm', set_f_back: 'Go back', set_f_long: 'Long press',
      set_tab_playback: 'Playback',
      set_tab_language: 'Language',
      set_tab_about: 'About',
      set_tab_terms: 'Terms of use', set_help_terms: 'The rules for using Life Player · ▲▼ to read',
      set_terms_title: 'Terms of use', set_terms_updated: 'Last updated: December 1, 2026',
      set_terms_body: '1. Purpose\nLife Player is a media player application. It plays playlists (M3U playlists or Xtream codes) that users add themselves. These terms govern the use of the application.\n\n' +
        '2. No content provided\nLife Player does not provide, sell, host or broadcast any content: no channels, no movies, no series. The application comes without any playlist. Life Player has no connection with playlist providers and does not check their content.\n\n' +
        '3. User responsibility\nUsers are solely responsible for the playlists and content they add and watch with Life Player. They agree to only use content they have the right to play, in compliance with the laws of their country and with copyright. Life Player cannot be held liable for any unlawful use.\n\n' +
        '4. Activation and access\nSome features require the device to be activated on the Life Player website, using the device\'s MAC address and code. Access (trial, subscription or lifetime) only concerns the application, never any content. Life Player may suspend access in case of abuse or fraudulent use.\n\n' +
        '5. Personal data\nLife Player stores the playlist, its name, favorites and settings on the device. For activation, the MAC address, the device code and, if the user sends it from the website, the playlist are kept by our activation service. This data is neither sold nor shared, and is only used to run the application. Users may ask for its deletion at any time.\n\n' +
        '6. Availability\nThe application is provided “as is”. The quality and availability of videos depend solely on the playlist provider and on the user\'s Internet connection. Life Player does not guarantee that every video can be played.\n\n' +
        '7. Updates\nLife Player may offer updates to improve the application or fix issues. These terms may change; the current version can always be read in Settings.\n\n' +
        '8. Third-party software\nLife Player uses open-source components and the TV\'s built-in video player. Their licenses remain applicable.\n\n' +
        '9. Acceptance\nUsing Life Player means accepting these terms. If you do not accept them, do not use the application.',
      set_reload: 'Reload',
      set_reloaded: 'Lists cleared: they will be reloaded next time you open them.',
      set_help_account: 'Your playlist, its expiry, reloading and changing subscription',
      set_help_playback: 'Live stream format',
      set_help_language: 'Language of the app menus and texts',
      set_help_about: 'App version, device and remote control cheat sheet',
      set_ok_hint: 'OK: select or change', set_reload_lists: 'Reload lists',
      set_qr_title: 'From your phone',
      set_playback_footer: 'Press OK on a setting to change its value. The change applies to the next playback.',
      set_playlist: 'Playlist', set_rename: 'Rename the playlist (leave empty to show the address)', set_rename_ph: 'E.g. Living room, Family plan',
      set_type: 'Type',
      set_expiry: 'Subscription expiry',
      set_mac: 'MAC address',
      set_code: 'Device code',
      set_access: 'Life Player access',
      set_change: 'Change subscription',
      set_change_q: 'Change subscription? The current playlist will be removed from this TV.',
      set_change_yes: 'Change',
      set_pl_title: 'My playlists', set_pl_help: 'Press OK on a playlist to use it. Up to {n} playlists on this TV.',
      set_pl_current: 'Current', set_pl_use: 'Use', set_pl_add: 'Add a playlist',
      set_pl_full: 'Maximum reached: delete a playlist to add another one.',
      set_pl_remove: 'Delete this playlist', set_pl_remove_q: 'Delete the current playlist from this TV?', set_pl_remove_yes: 'Delete',
      set_qr_text: 'Scan with your phone to send your playlist',
      set_opt_format: 'Live stream format',
      set_opt_format_desc: 'Try HLS if some channels don\'t start or keep cutting out',
      set_opt_format_note: 'applied the next time channels are loaded',
      set_opt_pic: 'Picture size', set_opt_pic_desc: 'Fit: nothing is cut · Fill screen: fills the screen, edges cut · Stretched: fills the screen, picture distorted', set_opt_pic_note: 'for channels, movies and series; can also be changed during a movie',
      set_saved: '{label}: {value} — {note}',
      set_lang_desc: 'Choisissez la langue de l\'application · Choose the app language',
      set_lang_auto: 'Automatic (TV language)',
      set_lang_current: 'Current: {lang}',
      set_tab_theme: 'Theme', set_help_theme: 'Pick the look of the app, it changes right away.',
      set_theme_gold: 'Black, Purple & Gold', set_theme_diamond: 'Amethyst Diamond', set_theme_blue: 'Black, Electric Blue & Gold', set_theme_zellige: 'Mosaic, Royal Blue & Gold',
      set_theme_colors: 'Colours', set_theme_dia: 'Diamond style', set_theme_dia_short: 'Diamond', set_theme_dia_help: 'Diamond-point quilting, with purple or blue.', set_theme_z3d: 'Mosaic 3D', set_theme_z3d_help: 'Raised tiles: glossy enamel, bevelled edges and recessed joints.',
      set_theme_on: 'On', set_theme_off: 'Off',
      set_version: 'Version', set_ui_online: 'interface of {v}', set_ui_local: 'installed interface (offline)',
      set_model: 'TV model', set_agesrc: 'Age ratings', set_agesrc_v: 'TMDB and Wikidata',
      set_keys: 'Remote control',
      set_k_ok: 'Open, confirm',
      set_k_long_key: 'OK (long press)',
      set_k_long: 'Add to / remove from favorites',
      set_k_ch: 'Next / previous channel',
      set_k_down: 'During a movie: audio and subtitles',
      set_k_back_key: 'Back',
      set_k_back: 'Go back to the previous screen',
      set_tab_favorites: 'Favorites',
      set_help_favorites: 'Your favorite channels, movies, series and radios.',
      set_fav_live: 'Favorite channels', set_fav_movie: 'Favorite movies', set_fav_series: 'Favorite series', set_fav_radio: 'Favorite radios',
      set_fav_view: 'View my favorites', set_fav_clear: 'Clear favorites',
      set_fav_clear_q: 'Remove all favorites (channels, movies, series and radios)?', set_fav_clear_yes: 'Clear', set_fav_cleared: 'Favorites cleared',
      set_fav_tip: 'Tip: a long press on OK adds or removes a favorite, anywhere in the app.'
    }
  });

  /** Version réellement en service : numéro du paquet installé + date de l'interface chargée depuis lifeplayertv.com/tv
      (ou « installée » si la télé a démarré sur sa copie locale). */
  function appVersion() {
    var pkg = '';
    try { pkg = tizen.application.getCurrentApplication().appInfo.version; } catch (e) { pkg = ''; }
    var src = String(window.LP_SOURCE || ''), v = src.indexOf('remote ') === 0 ? src.slice(7) : '';
    var m = v.match(/^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})/);
    var ui = m ? T('set_ui_online', { v: m[3] + '/' + m[2] + '/' + m[1] + ' ' + m[4] + ':' + m[5] }) : T('set_ui_local');
    return 'Life Player ' + (window.LP_APP_VERSION ? window.LP_APP_VERSION + '  ·  Samsung ' : 'Samsung ') + (pkg || '1.1') + '  ·  ' + ui;
  }
  // Rubriques de la colonne de gauche : nom + état actuel en une ligne (summary)
  var SECTIONS = [
    { id: 'account', icon: '👤', label: 'set_nav_account' },
    { id: 'playback', icon: '▶', label: 'set_tab_playback' },
    { id: 'favorites', icon: '★', label: 'set_tab_favorites' },
    { id: 'language', icon: '🌐', label: 'set_tab_language' },
    { id: 'theme', icon: '◆', label: 'set_tab_theme' },
    { id: 'about', icon: 'ℹ', label: 'set_nav_about' },
    { id: 'terms', icon: '§', label: 'set_nav_terms' }
  ];

  function summary(id) {
    try {
      if (id === 'account') {
        var n = App.state.playlists.length;
        return { gold: Panel.label(), rest: n ? (n === 1 ? T('set_sum_pl1') : T('set_sum_pln', { n: n })) : '' };
      }
      if (id === 'playback') {
        var pic = U.store.get('pic_size', 'fit');
        return { rest: T('set_sum_live', { f: U.store.get('live_format', 'ts') === 'm3u8' ? 'HLS' : 'TS' }) + ' · ' + T(pic === 'zoom' ? 'pb_fmt_zoom' : pic === 'stretch' ? 'pb_fmt_stretch' : 'pb_fmt_fit') };
      }
      if (id === 'favorites') {
        var radios = U.store.get('radio_favorites', []) || [], f = App.state.favorites.length + radios.length;
        return { rest: f ? T('set_sum_fav', { n: f }) : T('set_sum_fav0') };
      }
      if (id === 'language') { var c = I18N.choice(); return { rest: c === 'fr' ? 'Français' : c === 'en' ? 'English' : T('set_lang_auto') }; }
      if (id === 'theme') return { rest: T(App.theme() === 2 ? 'set_theme_blue' : App.theme() === 3 ? 'set_theme_zellige' : 'set_theme_gold') + (App.diamond() ? ' · ' + T('set_theme_dia_short') : '') + (App.theme() === 3 && App.zellige3d() ? ' · ' + T('set_theme_z3d') : '') };
      if (id === 'about') return { rest: T('set_sum_version', { v: window.LP_APP_VERSION || '' }) };
      if (id === 'terms') return { rest: T('set_sum_terms') };
    } catch (e) {}
    return { rest: '' };
  }
  function updateSummaries() {
    if (!S || !S.subs) return;
    SECTIONS.forEach(function (s) {
      var box = S.subs[s.id], m = summary(s.id);
      if (!box) return;
      box.innerHTML = '';
      if (m.gold) box.appendChild(el('span.g', { text: m.gold }));
      if (m.gold && m.rest) box.appendChild(document.createTextNode(' · '));
      if (m.rest) box.appendChild(document.createTextNode(m.rest));
    });
  }

  function injectCss() {
    if (document.getElementById('css-settings')) return;
    var s = document.createElement('style');
    s.id = 'css-settings';
    s.textContent = [
      '.set-screen { position: absolute; left: 0; top: 0; right: 0; bottom: 0; background: var(--bg); }',
      '.set-bar { position: absolute; left: 160px; right: 60px; top: 134px; height: 84px; display: flex; align-items: center; }',
      '.set-bar > * { margin-right: 14px; white-space: nowrap; flex-shrink: 0; }',
      
      '.set-screen .set-bar .tab.focused { background: var(--accent); color: var(--on-accent); border-color: #fff; }',
      '.set-bar > *:last-child { margin-right: 0; }',
      '.set-bar .set-spacer { flex: 1; }',
      '.set-help { position: absolute; left: 164px; right: 60px; top: 232px; font-size: 24px; color: var(--muted); }',
      '.set-panel { position: absolute; left: 160px; right: 60px; top: 276px; bottom: 40px; padding: 40px 54px; }',
      '.set-cols { display: flex; align-items: flex-start; }',
      '.set-main { flex: 1; min-width: 0; margin-right: 60px; }',
      '.set-line { display: flex; align-items: baseline; padding: 12px 0; border-bottom: 1px solid rgba(139,92,199,.25); }',
      '.set-k { width: 380px; flex: 0 0 380px; color: var(--muted); font-size: 26px; margin-right: 24px; }',
      '.set-v { flex: 1; min-width: 0; font-size: 30px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.set-actions { margin-top: 36px; }',
      '.set-qr { width: 400px; flex: 0 0 400px; display: flex; flex-direction: column; align-items: center; text-align: center; background: var(--panel-2); border-radius: 18px; padding: 34px 30px; }',
      '.set-qr-t { margin-top: 22px; font-size: 24px; line-height: 1.45; }',
      '.set-qr-site { margin-top: 10px; font-size: 24px; font-weight: 700; color: var(--accent); }',
      '.set-title { font-size: 36px; font-weight: 800; margin-bottom: 10px; }',
      '.set-desc { color: var(--muted); font-size: 24px; line-height: 1.4; margin-bottom: 30px; }',
      '.set-opt { display: flex; align-items: center; max-width: 1300px; padding: 24px 30px; border-radius: 16px; background: var(--panel-2); border: 4px solid transparent; }',
      '.set-opt.focused { background: var(--focus-bg); border-color: var(--accent); transform: scale(1.02); }',
      '.set-opt-txt { flex: 1; min-width: 0; margin-right: 30px; }',
      '.set-opt-l { font-size: 30px; font-weight: 700; }',
      '.set-opt-d { font-size: 22px; color: var(--muted); margin-top: 6px; line-height: 1.4; }',
      '.set-pill { background: var(--accent); color: var(--on-accent); font-weight: 800; font-size: 26px; padding: 8px 26px; border-radius: 30px; min-width: 130px; text-align: center; }',
      '.set-langs { display: flex; flex-direction: column; align-items: flex-start; }',
      '.set-langs > .btn { margin-bottom: 22px; }',
      '.set-about-head { display: flex; align-items: center; margin-bottom: 14px; }',
      '.set-about-head img { height: 100px; margin-right: 22px; }',
      '.set-about-name { font-size: 40px; font-weight: 800; }',
      '.set-about-name b { color: var(--accent); }',
      '.set-keys { width: 620px; flex: 0 0 620px; }',
    '.set-about .set-line { display: block; padding: 10px 0; }',
    '.set-about .set-k { width: auto; display: block; margin: 0 0 4px 0; font-size: 24px; }',
    '.set-about .set-v { display: block; white-space: normal; font-size: 28px; }',
      '.set-keys-t { font-size: 28px; font-weight: 800; margin-bottom: 12px; color: var(--accent); }',
      '.set-key { display: flex; align-items: center; padding: 7px 0; font-size: 24px; }',
      '.set-kbd { flex: 0 0 250px; width: 250px; margin-right: 20px; }',
      '.set-kbd span { display: inline-block; background: var(--violet); border: 2px solid var(--violet-light); border-radius: 10px; padding: 4px 14px; font-weight: 700; font-size: 22px; }',
      '.set-notice { margin-top: 30px; text-align: left; }',
      '.set-panel { overflow: hidden; }',
      '.set-term { max-width:1500px; padding:18px 26px; margin-bottom:14px; border-radius:16px; background:#140a22; border:3px solid transparent; }',
      '.set-term.focused { background:var(--focus-bg); border-color:var(--accent); }',
      '.set-term .tt { font-size:28px; font-weight:800; color:var(--accent); }',
      '.set-term .tx { font-size:24px; line-height:1.45; margin-top:6px; }',
      '.set-pl .pico { flex: 0 0 54px; margin-right: 20px; }',
      '.set-pl { display: flex; align-items: center; max-width: 1100px; padding: 16px 24px; margin-bottom: 14px; border-radius: 16px; background: #140a22; border: 3px solid #2a1a44; }',
      '.set-pl.current { background: #2a1248; border-color: rgba(255,200,40,.45); }',
      '.set-pl.focused { background: var(--focus-bg); border-color: var(--accent); }',
      '.set-pl-ic { width: 54px; height: 54px; flex: 0 0 54px; margin-right: 20px; display: flex; align-items: center; justify-content: center; border-radius: 50%; border: 2px solid rgba(255,200,40,.6); background: #1e0d36; }',
      '.set-pl-txt { flex: 1; min-width: 0; }',
      '.set-pl-n { font-size: 30px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.set-pl-k { font-size: 22px; color: var(--muted); margin-top: 2px; }',
      '.set-pl-badge { font-size: 24px; font-weight: 800; padding: 6px 22px; border-radius: 10px; border: 2px solid var(--accent); color: var(--accent); margin-left: 20px; }',
      '.set-pl.current .set-pl-badge, .set-pl.focused .set-pl-badge { background: var(--accent); color: var(--on-accent); }',
      /* ---- comme Android ---- */
      '.set-bar { top: 118px; height: 92px; }',
      
      '.set-help { top: 226px; font-size: 26px; padding-bottom: 22px; border-bottom: 2px solid #24143a; left: 130px; right: 0; padding-left: 36px; }',
      '.set-help .ok { margin-left: 48px; }',
      '.set-panel { top: 296px; padding: 44px 48px 40px 20px; bottom: 0; right: 40px; }',
      '.set-title { font-size: 44px; color: var(--accent); margin-bottom: 18px; }',
      /* comme Android : titres dorés aussi en thème Diamant (au lieu de l'argent) */
      'body.lp-diamond .set-screen .set-title { background-image: none; color: #e2b85a; -webkit-text-fill-color: #e2b85a; -webkit-filter: none; filter: none; }',
      '.set-desc { font-size: 26px; }',
      '.set-pl { max-width: 1050px; padding: 26px 30px; border-radius: 18px; margin-bottom: 22px; }',
      '.set-pl .pico { flex: 0 0 60px; margin-right: 26px; }',
      '.set-pl-n { font-size: 32px; }',
      '.set-pl-k { font-size: 26px; margin-top: 8px; }',
      '.set-pl-badge { font-size: 28px; padding: 10px 24px; border-radius: 12px; }',
      '.set-qr { width: 600px; flex: 0 0 600px; padding: 44px 40px; border-radius: 28px; background: #1b1424; }',
      '.set-qr-title { font-size: 40px; font-weight: 800; margin-bottom: 26px; }',
      '.set-qr-t { font-size: 28px; }',
      '.set-opt { max-width: none; padding: 30px 34px; margin-bottom: 24px; border-radius: 18px; }',
      '.set-opt-l { font-size: 32px; }',
      '.set-opt-d { font-size: 26px; margin-top: 10px; }',
      '.set-pill { border-radius: 12px; font-size: 30px; padding: 12px 24px; min-width: 0; }',
      '.set-foot { color: var(--muted); font-size: 26px; margin-top: 12px; }',
      '.set-langs { flex-direction: row; display: flex; }',
      '.set-themes { display: flex; flex-direction: column; align-items: stretch; width: 680px; }',
      '.set-dia { display: flex; flex-direction: row; }',
      '.set-dia > .btn, .set-dia > .btn + .btn { margin: 0 24px 0 0 !important; font-size: 32px; padding: 22px 40px; }',
      '.set-th-h { color: #f6eedd; font-size: 30px; font-weight: 700; margin: 6px 0 18px; }',
      '.set-langs > .btn { margin: 0 28px 0 0; font-size: 32px; padding: 22px 40px; }',
      '.set-themes > .btn, .set-themes > .btn + .btn { margin: 0 0 22px 0 !important; font-size: 32px; padding: 22px 40px; justify-content: flex-start; }',
      '.set-actions > .btn + .btn { margin-left: 24px; }',
      /* tailles exactes d'Android (x2) : lignes de playlist, options, lignes d'information */
      '.set-pl { padding: 20px 32px; margin-bottom: 20px; border-radius: 20px; }',
      '.set-pl-n { font-size: 30px; font-weight: 600; }',
      '.set-pl-k { font-size: 24px; margin-top: 4px; }',
      '.set-pl-badge { font-size: 26px; padding: 8px 24px; }',
      '.set-opt { padding: 24px 32px; border-radius: 20px; }',
      '.set-opt-l { font-size: 30px; font-weight: 600; }',
      '.set-opt-d { font-size: 24px; margin-top: 4px; }',
      '.set-pill { font-size: 28px; padding: 8px 24px; }',
      '.set-k { width: 340px; flex: 0 0 340px; font-size: 28px; }',
      '.set-v { font-size: 28px; font-weight: 600; }',
      '.set-foot { font-size: 24px; }',
      /* ---- Nouvelle mise en page (maquette validée) : rubriques à gauche, contenu à droite, touches en bas ---- */
      '.set-screen { background: radial-gradient(1200px 700px at 80% -10%, rgba(139,92,199,.18), transparent 60%), #0b0612; }',
      '.set-nav { position: absolute; left: 140px; top: 112px; width: 560px; bottom: 70px; padding: 26px 26px 0 26px; border-right: 1px solid rgba(226,184,90,.14); }',
      '.set-nav-h { font-size: 44px; font-weight: 800; margin: 0 0 14px 8px; }',
      '.set-it { display: flex; align-items: center; padding: 12px 20px; margin-bottom: 8px; border-radius: 20px; border: 3px solid transparent; }',
      '.set-it .ic { width: 58px; height: 58px; flex: 0 0 58px; margin-right: 22px; border-radius: 16px; display: flex; align-items: center; justify-content: center; background: #231536; color: var(--accent); font-size: 26px; }',
      '.set-it .tx { flex: 1; min-width: 0; }',
      '.set-it .t { font-size: 28px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.set-it .s { font-size: 20px; color: var(--muted); margin-top: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.set-it .s .g { color: var(--accent); }',
      '.set-it .chev { font-size: 32px; color: var(--muted); margin-left: 14px; }',
      '.set-it.selected { background: rgba(226,184,90,.07); border-color: rgba(226,184,90,.35); }',
      '.set-it.focused { background: linear-gradient(90deg, rgba(226,184,90,.18), rgba(226,184,90,.05)); border-color: var(--accent); box-shadow: 0 0 0 6px rgba(226,184,90,.12), 0 18px 40px rgba(0,0,0,.45); }',
      '.set-it.focused .ic { background: var(--accent); color: var(--on-accent); }',
      '.set-it.focused .chev { color: var(--accent); }',
      '.set-screen .set-panel { left: 720px; top: 112px; right: 40px; bottom: 70px; padding: 34px 30px 30px 34px; }',
      '.set-foot-keys { position: absolute; left: 120px; right: 0; bottom: 0; height: 70px; display: flex; align-items: center; padding-left: 46px; border-top: 1px solid rgba(226,184,90,.14); background: #08040e; font-size: 21px; color: var(--muted); }',
      '.set-foot-keys > div { margin-right: 44px; white-space: nowrap; }',
      '.set-foot-keys b { display: inline-block; padding: 3px 12px; border-radius: 8px; background: #231536; color: #f6eedd; margin-right: 10px; font-size: 19px; }',
      /* carte d'accès */
      '.set-hero { position: relative; overflow: hidden; display: flex; align-items: center; padding: 30px 38px; margin-bottom: 34px; border-radius: 26px; background: linear-gradient(120deg, #2a1745 0%, #1a1029 55%, #24163a 100%); border: 1px solid rgba(226,184,90,.35); }',
      '.set-hero-b { width: 104px; height: 104px; flex: 0 0 104px; margin-right: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: radial-gradient(circle at 30% 30%, #f6d98d, #b07a22); color: var(--on-accent); font-size: 48px; box-shadow: 0 10px 30px rgba(226,184,90,.35); }',
      '.set-hero-m { flex: 1; min-width: 0; }',
      '.set-hero-k { font-size: 22px; color: var(--muted); }',
      '.set-hero-v { font-size: 38px; font-weight: 800; margin-top: 6px; color: #f6eedd; line-height: 1.15; }',
      '.set-hero-f { margin-left: 30px; font-size: 22px; flex: 0 0 auto; }',
      '.set-hero-f > div { display: flex; margin: 6px 0; }',
      '.set-hero-f span { color: var(--muted); width: 250px; flex: 0 0 250px; }',
      '.set-hero-f b { font-family: Consolas, monospace; letter-spacing: 1px; }',
      '.set-sec-t { font-size: 21px; letter-spacing: 3px; text-transform: uppercase; color: var(--accent); font-weight: 800; margin: 0 0 14px 4px; }',
      '.set-screen .set-pl { max-width: none; padding: 18px 26px; margin-bottom: 12px; border-radius: 18px; background: #1a1029; border: 3px solid transparent; }',
      '.set-screen .set-pl.current { background: #1a1029; border-color: transparent; }',
      '.set-screen .set-pl.focused { background: var(--focus-bg); border-color: var(--accent); box-shadow: 0 0 0 6px rgba(226,184,90,.12); }',
      '.set-screen .set-pl-badge { border-radius: 30px; font-size: 22px; padding: 6px 18px; }',
      '.set-screen .set-pl.current .set-pl-badge { background: rgba(94,227,155,.14); color: #5ee39b; border-color: transparent; }',
      '.set-screen .set-pl.focused:not(.current) .set-pl-badge { background: var(--accent); color: var(--on-accent); }',
      '.set-pl.add { background: transparent; border: 3px dashed rgba(226,184,90,.4); }',
      '.set-pl.add .set-pl-n { color: var(--accent); }',
      '.set-pl-plus { width: 54px; height: 54px; flex: 0 0 54px; margin-right: 26px; border-radius: 14px; background: #231536; color: var(--accent); font-size: 30px; display: flex; align-items: center; justify-content: center; }',
      '.set-hint { font-size: 21px; color: var(--muted); margin: 6px 4px 26px; }',
      '.set-screen .set-qr { width: 420px; flex: 0 0 420px; padding: 32px; border-radius: 26px; background: #1a1029; border: 1px solid rgba(226,184,90,.14); }',
      '.set-screen .set-qr-title { font-size: 30px; margin-bottom: 18px; }',
      '.set-screen .set-qr-t { font-size: 22px; color: var(--muted); }',
      '.set-screen .set-main { margin-right: 36px; }',
      '.set-screen .set-v { white-space: normal; overflow: visible; }',
      /* fenêtre d'une playlist (appui long) */
      '.dialog.lux.set-plmenu { width: 980px; max-width: 980px; }',
      '.set-plmenu .field { width: 100%; margin: 10px 0 6px; box-sizing: border-box; }',
      '.set-plmenu .lux-sub { text-align: left; }'
    ].join('\n');
    document.head.appendChild(s);
  }

  var S = null;

  function line(label, value, extraCls) {
    var v = el('div.set-v' + (extraCls ? '.' + extraCls : ''), { text: value === null || value === undefined || value === '' ? '—' : String(value) });
    return { row: el('div.set-line', null, [el('div.set-k', { text: label }), v]), value: v };
  }

  /** Recrée le fournisseur : vide aussi le cache M3U et applique le format des chaînes. */
  function resetLists() {
    App.reloadAll(true);
    if (App.state.source) {
      try { App.state.provider = Api.provider(App.state.source); } catch (e) { /* on garde l'ancien */ }
    }
  }

  function expiryText() {
    var src = App.state.source;
    if (!src) return '—';
    var r = Api.resolve(src);
    if (!r || r.type !== 'xtream') return '—';      // les listes M3U n'ont pas de date d'expiration
    return App.state.expiry || '…';
  }

  /* ------------------------------------------------------------------ Sections */
  /** Renommer la playlist : le nom remplace l'adresse du lien partout (vide = retour à l'adresse). */
  function renameRow(src) {
    var i = el('input.field.focusable', { type: 'text', placeholder: T('set_rename_ph'), autocomplete: 'off', maxlength: '40' });
    i.value = src.name || '';
    i.addEventListener('select', function () { i.focus(); });
    i.addEventListener('blur', function () {
      var v = i.value.trim().slice(0, 40);
      if (v) src.name = v; else delete src.name;
      App.updateCurrent(src);
    });
    return el('div', { style: { margin: '10px 0 18px', maxWidth: '760px' } }, [el('div.label', { text: T('set_rename') }), i]);
  }

  /** Appui long sur une playlist : la renommer ou la supprimer. */
  function plMenu(pl) {
    var ov = U.$('#overlay');
    var prevScope = Nav.scope, prevFocus = Nav.current;
    var bg = el('div.dialog-bg.lux-bg');
    function close() { bg.remove(); App.popKeys(); Nav.setScope(prevScope, prevFocus); }
    var input = el('input.field.focusable', { type: 'text', placeholder: T('set_rename_ph'), autocomplete: 'off', maxlength: '40' });
    input.value = pl.name || '';
    input.addEventListener('select', function () { input.focus(); });
    var save = UI.button(T('set_pl_save'), '✓', { primary: true, onSelect: function () {
      App.renamePlaylist(pl, input.value); close(); showSection('account');
    } });
    var del = UI.button(T('set_pl_del'), '✕', { onSelect: function () {
      var name = Api.label(pl); close();
      UI.confirm(T('set_pl_del_q', { n: name }), T('set_pl_remove_yes'), function () { App.removePlaylist(pl); showSection('account'); });
    } });
    var cancel = UI.button(T('cancel'), null, { onSelect: close });
    bg.appendChild(el('div.dialog.lux.set-plmenu', null, [
      el('div.lux-line'),
      el('div.lux-title', { text: Api.label(pl) }),
      el('div.lux-sub', { text: T('set_pl_name') }),
      input,
      el('div.lux-actions', null, [save, del, cancel])
    ]));
    ov.appendChild(bg);
    App.pushKeys(function (k) { if (k === 'back') { close(); return true; } return false; });
    Nav.setScope(bg, input);
  }

  function buildAccount() {
    var src = App.state.source;
    var acc = el('div.set-hero-v', { text: Panel.label() || '—' });
    S.accessEl = acc;
    var hero = el('div.set-hero', null, [
      el('div.set-hero-b', { text: '✦' }),
      el('div.set-hero-m', null, [el('div.set-hero-k', { text: T('set_access') }), acc]),
      el('div.set-hero-f', null, [
        el('div', null, [el('span', { text: T('set_mac') }), el('b', { text: Panel.mac || '—' })]),
        el('div', null, [el('span', { text: T('set_code') }), el('b', { text: Panel.code || '—' })])
      ])
    ]);

    // Playlists : OK = l'utiliser ; appui long = renommer / supprimer
    var plBox = el('div.set-pls');
    App.state.playlists.forEach(function (pl) {
      var current = App.samePlaylist(pl, src);
      var r = Api.resolve(pl);
      var kind = pl.type === 'xtream' ? 'Xtream' : (r && r.type === 'xtream' ? 'M3U (Xtream)' : 'M3U');
      var sub = el('div.set-pl-k', { text: kind });
      if (current) {
        var ex = expiryText();
        if (ex && ex !== '—') { var exEl = el('span', { text: T('set_pl_until', { d: ex }) }); sub.appendChild(document.createTextNode(' · ')); sub.appendChild(exEl); S.expiryEl = exEl; }
      }
      var badge = el('span.set-pl-badge', { text: current ? '● ' + T('set_pl_current') : T('set_pl_use') });
      var row = el('div.set-pl.focusable' + (current ? '.current' : ''), null, [
        window.LPIcon ? window.LPIcon.pico('live', 54) : null,
        el('div.set-pl-txt', null, [el('div.set-pl-n', { text: Api.label(pl) }), sub]),
        badge
      ]);
      row.addEventListener('select', function () { if (!current) App.switchPlaylist(pl); });
      row.addEventListener('longselect', function () { plMenu(pl); });
      plBox.appendChild(row);
    });
    if (App.state.playlists.length < App.MAX_PLAYLISTS) {
      var add = el('div.set-pl.add.focusable', null, [
        el('div.set-pl-plus', { text: '＋' }),
        el('div.set-pl-txt', null, [el('div.set-pl-n', { text: T('set_pl_add') }), el('div.set-pl-k', { text: T('set_pl_help', { n: App.MAX_PLAYLISTS }) })])
      ]);
      add.addEventListener('select', function () { App.go('setup', { adding: true }); });
      plBox.appendChild(add);
    } else plBox.appendChild(el('div.set-desc', { text: T('set_pl_full') }));

    var main = el('div.set-main', null, [
      el('div.set-sec-t', { text: T('set_pl_title') }),
      plBox,
      App.state.playlists.length ? el('div.set-hint', { text: T('set_pl_long') }) : null,
      el('div.set-sec-t', { text: T('set_maint') }),
      el('div.set-actions', { style: { marginTop: '0' } }, [
        UI.button(T('set_reload_lists'), '⟳', { onSelect: function () { resetLists(); UI.toast(T('set_reloaded'), 3500); } })
      ])
    ]);
    var qr = el('div.set-qr', null, [
      el('div.set-qr-title', { text: T('set_qr_title') }),
      UI.qr(Panel.siteUrl(), 220),
      el('div.set-qr-t', { text: T('set_qr_text') }),
      el('div.set-qr-site', { text: Panel.siteLabel })
    ]);
    return el('div', null, [hero, el('div.set-cols', null, [main, qr])]);
  }
  function buildPlayback() {
    var options = [{
      key: 'live_format', def: 'ts', label: T('set_opt_format'), desc: T('set_opt_format_desc'), note: T('set_opt_format_note'),
      values: [{ v: 'ts', t: 'TS' }, { v: 'm3u8', t: 'HLS' }],
      onChange: resetLists
    }, {
      key: 'pic_size', def: 'fit', label: T('set_opt_pic'), desc: T('set_opt_pic_desc'), note: T('set_opt_pic_note'),
      values: [{ v: 'fit', t: T('pb_fmt_fit') }, { v: 'zoom', t: T('pb_fmt_zoom') }, { v: 'stretch', t: T('pb_fmt_stretch') }],
      onChange: function (v) { Player.setFormat(v); }
    }];
    var box = el('div');
    options.forEach(function (o) {
      function idxOf(v) { for (var i = 0; i < o.values.length; i++) if (o.values[i].v === v) return i; return 0; }
      var cur = idxOf(U.store.get(o.key, o.def));
      var pill = el('span.set-pill', { text: o.values[cur].t });
      var row = el('div.set-opt.focusable', null, [
        el('div.set-opt-txt', null, [el('div.set-opt-l', { text: o.label }), el('div.set-opt-d', { text: o.desc })]),
        pill
      ]);
      row.addEventListener('select', function () {
        cur = (cur + 1) % o.values.length;
        U.store.set(o.key, o.values[cur].v);
        pill.textContent = o.values[cur].t;
        if (o.onChange) o.onChange(o.values[cur].v);
        UI.toast(T('set_saved', { label: o.label, value: o.values[cur].t, note: o.note }), 3500);
        updateSummaries();
      });
      box.appendChild(row);
    });
    return el('div', null, [el('div.set-title', { text: T('set_tab_playback') }), box, el('div.set-foot', { text: T('set_playback_footer') })]);
  }

  function buildLanguage() {
    var cur = I18N.choice();
    var names = { auto: T('set_lang_auto'), fr: 'Français', en: 'English' };
    var langs = el('div.set-langs');
    [{ c: 'auto', ic: '📺' }, { c: 'fr', ic: null }, { c: 'en', ic: null }].forEach(function (l) {
      langs.appendChild(UI.button(names[l.c], l.ic, {
        primary: l.c === cur,
        onSelect: function () { I18N.setChoice(l.c); location.reload(); }
      }));
    });
    return el('div', null, [
      el('div.set-title', { text: T('set_tab_language') }),
      el('div.set-desc', { text: T('set_help_language') }),
      langs
    ]);
  }

  /** Thème : deux gros boutons, celui en cours mis en avant ; le changement est immédiat (l'accueil reste Noir & Or) */
  function buildTheme() {
    // Couleurs (violet ou bleu) puis option Diamant, valable avec les deux
    var cur = App.theme(), dia = App.diamond();
    var box = el('div.set-themes');
    [{ v: 0, ic: '●', k: 'set_theme_gold' }, { v: 2, ic: '⚡', k: 'set_theme_blue' }, { v: 3, ic: '✦', k: 'set_theme_zellige' }].forEach(function (o) {
      box.appendChild(UI.button(T(o.k), o.ic, { primary: o.v === cur, onSelect: function () { App.setTheme(o.v); showSection('theme'); } }));
    });
    var dbox = el('div.set-dia');
    [{ on: true, ic: '◆', k: 'set_theme_on' }, { on: false, ic: '○', k: 'set_theme_off' }].forEach(function (o) {
      dbox.appendChild(UI.button(T(o.k), o.ic, { primary: o.on === dia, onSelect: function () { App.setDiamond(o.on); showSection('theme'); } }));
    });
    var diaCol = el('div.set-optcol', null, [el('div.set-th-h', { text: T('set_theme_dia') }), el('div.set-desc', { text: T('set_theme_dia_help') }), dbox]);
    // Zellige 3D : option du thème zellige seulement, à côté de Diamant (tout reste visible sans défiler)
    var opts = el('div.set-opts', { style: { display: 'flex', alignItems: 'flex-start' } }, [diaCol]);
    if (cur === 3) {
      var z3 = App.zellige3d(), zbox = el('div.set-dia');
      [{ on: true, ic: '✦', k: 'set_theme_on' }, { on: false, ic: '○', k: 'set_theme_off' }].forEach(function (o) {
        zbox.appendChild(UI.button(T(o.k), o.ic, { primary: o.on === z3, onSelect: function () { App.setZellige3d(o.on); showSection('theme'); } }));
      });
      diaCol.style.width = '520px'; diaCol.style.marginRight = '56px';
      opts.appendChild(el('div.set-optcol', { style: { width: '520px' } }, [el('div.set-th-h', { text: T('set_theme_z3d') }), el('div.set-desc', { text: T('set_theme_z3d_help') }), zbox]));
    }
    return el('div', null, [el('div.set-title', { text: T('set_tab_theme') }),
      el('div.set-th-h', { text: T('set_theme_colors') }), box, opts]);
  }

  function buildAbout() {
    var model = '';
    try { if (typeof webapis !== 'undefined' && webapis.productinfo) model = webapis.productinfo.getRealModel(); } catch (e) { model = ''; }

    var info = el('div.set-main.set-about', null, [
      el('div.set-about-head', null, [el('img', { src: 'img/logo_mark.png', alt: '' }), el('img.set-about-word', { src: 'img/logo_word.png', alt: 'Life Player' })]),
      line(T('set_version'), appVersion()).row,
      line(T('set_mac'), Panel.mac, 'mono').row,
      model ? line(T('set_model'), model).row : null,
      line(T('set_agesrc'), T('set_agesrc_v')).row
    ]);

    function key(k, desc) { return el('div.set-key', null, [el('div.set-kbd', null, [el('span', { text: k })]), el('div', { text: desc })]); }
    var keys = el('div.set-keys', null, [
      el('div.set-keys-t', { text: T('set_keys') }),
      key('OK', T('set_k_ok')),
      key(T('set_k_long_key'), T('set_k_long')),
      key('CH + / CH −', T('set_k_ch')),
      key('▼', T('set_k_down')),
      key(T('set_k_back_key'), T('set_k_back'))
    ]);

    return el('div', null, [
      el('div.set-cols', null, [info, keys]),
      el('div.notice.set-notice', { text: T('notice') })
    ]);
  }

  function buildFavorites() {
    function count(prefix) {
      return App.state.favorites.filter(function (k) { return k.indexOf(prefix + ':') === 0; }).length;
    }
    var radios = U.store.get('radio_favorites', []);
    var actions = el('div.set-actions', null, [
      UI.button(T('set_fav_view'), '★', { primary: true, onSelect: function () { App.go('favorites'); } })
    ]);
    if (App.state.favorites.length || (radios && radios.length)) {
      var clear = UI.button(T('set_fav_clear'), '🗑', {
        onSelect: function () {
          UI.confirm(T('set_fav_clear_q'), T('set_fav_clear_yes'), function () {
            App.state.favorites.length = 0;
            App.saveFavorites();
            U.store.set('radio_favorites', []);
            UI.toast(T('set_fav_cleared'), 2500);
            showSection('favorites');
          });
        }
      });
      clear.style.marginLeft = '20px';
      actions.appendChild(clear);
    }
    return el('div.set-main', null, [
      el('div.set-title', { text: T('set_tab_favorites') }),
      line(T('set_fav_live'), String(count('live'))).row,
      line(T('set_fav_movie'), String(count('movie'))).row,
      line(T('set_fav_series'), String(count('series'))).row,
      line(T('set_fav_radio'), String(radios ? radios.length : 0)).row,
      actions,
      el('div.set-desc', { text: T('set_fav_tip'), style: { marginTop: '30px' } })
    ]);
  }

  /** Conditions générales : un bloc par article, la télécommande passe de l'un à l'autre (▲▼). */
  function buildTerms() {
    var box = el('div', null, [
      el('div.set-title', { text: T('set_terms_title') }),
      el('div.set-desc', { text: T('set_terms_updated'), style: { marginBottom: '18px' } })
    ]);
    T('set_terms_body').split('\n\n').forEach(function (block) {
      var nl = block.indexOf('\n');
      var title = nl > 0 ? block.slice(0, nl) : block, text = nl > 0 ? block.slice(nl + 1) : '';
      box.appendChild(el('div.set-term.focusable', null, [el('div.tt', { text: title }), text ? el('div.tx', { text: text }) : null]));
    });
    return box;
  }

  var BUILDERS = { account: buildAccount, playback: buildPlayback, favorites: buildFavorites, language: buildLanguage, theme: buildTheme, about: buildAbout, terms: buildTerms };

  function showSection(id) {
    if (!BUILDERS[id]) id = 'account';
    var focusInPanel = Nav.current && Nav.current.el && S.panel.contains(Nav.current.el);
    S.section = id;
    SECTIONS.forEach(function (s) { S.tabs[s.id].classList.toggle('selected', s.id === id); });
    S.accessEl = null; S.expiryEl = null;
    S.panel.innerHTML = '';
    S.panel.scrollTop = 0;
    S.panel.appendChild(BUILDERS[id]());
    updateSummaries();
    if (focusInPanel) Nav.focus(S.tabs[id]);
  }

  App.register('settings', {
    render: function (params, entry) {
      injectCss();
      var r = (entry && entry.restore) || {};
      S = { section: r.section || params.section || 'account', tabs: {}, subs: {}, accessEl: null, expiryEl: null };

      var root = S.root = el('div.set-screen');
      root.appendChild(UI.header(T('set_title')));
      root.appendChild(window.LPRail('settings'));
      root.classList.add('lp-dark');

      // Colonne des rubriques : nom + état actuel ; la rubrique s'affiche dès qu'elle reçoit le focus
      var nav = el('div.set-nav', null, [el('div.set-nav-h', { text: T('set_title') })]);
      SECTIONS.forEach(function (s) {
        var sub = el('div.s');
        var t = el('div.set-it.focusable', null, [
          el('div.ic', { text: s.icon }),
          el('div.tx', null, [el('div.t', { text: T(s.label) }), sub]),
          el('div.chev', { text: '›' })
        ]);
        t.addEventListener('select', function () { showSection(s.id); });
        t._zone = {
          el: t, simple: true,
          rect: function () { return t.getBoundingClientRect(); },
          focus: function () { t.classList.add('focused'); },
          blur: function () { t.classList.remove('focused'); },
          key: function (k) { if (k === 'enter') { t.dispatchEvent(new CustomEvent('select')); return true; } return false; },
          onFocus: function () { if (S && S.section !== s.id) showSection(s.id); }
        };
        S.tabs[s.id] = t; S.subs[s.id] = sub;
        nav.appendChild(t);
      });
      root.appendChild(nav);

      S.panel = el('div.panel.set-panel.vscroll');
      root.appendChild(S.panel);

      function fk(k, txt) { return el('div', null, [el('b', { text: k }), document.createTextNode(txt)]); }
      root.appendChild(el('div.set-foot-keys', null, [
        fk('▲ ▼', T('set_f_nav')), fk('►', T('set_f_enter')), fk('OK', T('set_f_ok')), fk(T('set_k_back_key'), T('set_f_back'))
      ]));

      showSection(S.section);
      return root;
    },
    firstFocus: function () { return S.tabs[S.section]; },

    saveState: function () { return { section: S.section }; },

    refresh: function () {
      if (!S || !S.root || !S.root.isConnected) return;
      if (S.accessEl) S.accessEl.textContent = Panel.label();
      if (S.expiryEl) S.expiryEl.textContent = expiryText();
    },

    leave: function () { if (S) { S.accessEl = null; S.expiryEl = null; } }
  });
})();

;
/* Life Player · écran « Guide TV », identique à Android : même habillage que le Direct (barre d'icônes,
   groupes, chaînes), barre de filtres en haut, émission en cours sous chaque chaîne et grille complète
   de la chaîne survolée à droite. OK : regarder en plein écran.
   Le guide (EPG) n'est demandé que pour les chaînes visibles à l'écran (jamais pour tout le catalogue).
   Compatible télés Samsung 2018+ (Chromium 56) : pas de ?. ni ??, pas d'async/await, pas de ...objet. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      gd_section: 'Guide TV',
      gd_help: 'OK : regarder · Appui long : favori',
      gd_my_favorites: 'Mes favoris',
      gd_all: 'Toutes les chaînes',
      gd_favorites: 'Favoris',
      gd_recent: 'Récemment regardés',
      gd_watch_live: 'Voir en direct',
      gd_loading_channels: 'Chargement des chaînes…',
      gd_loading_program: 'Chargement du programme…',
      gd_retry: 'Réessayer',
      gd_no_channels: 'Aucune chaîne',
      gd_no_fav: 'Aucune chaîne en favori',
      gd_no_fav_help: 'Faites un appui long sur OK sur une chaîne pour l\'ajouter.',
      gd_no_recent: 'Aucune chaîne regardée pour l\'instant',
      gd_program_unavailable: 'Programme non disponible',
      gd_program_unavailable_channel: 'Programme non disponible pour cette chaîne.',
      gd_on_now: 'EN COURS',
      gd_choose_channel_program: 'Survolez une chaîne pour voir son programme',
      gd_schedule_help: 'OK : regarder en plein écran · Appui long : favori',
      gd_channel_number: 'N° {n}'
    },
    en: {
      gd_section: 'TV Guide',
      gd_help: 'OK: watch · Long press: favorite',
      gd_my_favorites: 'My favorites',
      gd_all: 'All channels',
      gd_favorites: 'Favorites',
      gd_recent: 'Recently watched',
      gd_watch_live: 'Watch live',
      gd_loading_channels: 'Loading channels…',
      gd_loading_program: 'Loading program…',
      gd_retry: 'Retry',
      gd_no_channels: 'No channels',
      gd_no_fav: 'No favorite channels',
      gd_no_fav_help: 'Long press OK on a channel to add it.',
      gd_no_recent: 'No channel watched yet',
      gd_program_unavailable: 'No program info',
      gd_program_unavailable_channel: 'No program info for this channel.',
      gd_on_now: 'ON NOW',
      gd_choose_channel_program: 'Hover a channel to see its program',
      gd_schedule_help: 'OK: watch full screen · Long press: favorite',
      gd_channel_number: 'No. {n}'
    }
  });

  /* ------------------------------------------------------------------ Mise en page (1920 × 1080) */
  // Mêmes proportions qu'Android : barre d'icônes, barre de filtres, groupes 250 dp, chaînes 380 dp, grille
  var RAIL = 120, LINE = 2, HEAD = 112, BAR_H = 130;
  var TOP = HEAD + BAR_H + LINE;                     // 244
  var COLH = 1080 - TOP;                             // 836
  var CAT = { x: RAIL + LINE, w: 500 };
  var CHN = { x: CAT.x + CAT.w + LINE, w: 760 };
  var RIGHT = { x: CHN.x + CHN.w + LINE + 8 };
  RIGHT.w = 1920 - RIGHT.x;
  var ROWH = 148, CATH = 100;
  var FAV_ID = '__fav', ALL_ID = '__all', RECENT_ID = '__recent';

  /* ------------------------------------------------------------------ Chargement du guide (partagé entre les visites) */
  var EPG_TTL = 30 * 60000;        // même durée que le cache d'App.epg
  var RETRY_MS = 5 * 60000;        // délai avant de redemander un guide en échec
  var MAX_PARALLEL = 4;            // requêtes simultanées au maximum
  var inflight = {};               // id chaîne → true pendant la requête
  var failedAt = {};               // id chaîne → date du dernier échec

  function injectCss() {
    if (window.LPLive) LPLive.css();         // habillage sombre du Direct (fond, lignes, focus doré)
    if (document.getElementById('css-guide')) return;
    var css = [
      '.gd-bar { position:absolute; left:' + (RAIL + LINE) + 'px; right:0; top:' + HEAD + 'px; height:' + BAR_H + 'px; display:flex; align-items:center; padding:0 28px; border-bottom:' + LINE + 'px solid #24143a; }',
      '.gd-bar .tab { margin-right:24px; }',
      
      '.gd-bar .gd-tv { display:inline-block; width:34px; height:26px; border:4px solid currentColor; border-radius:7px; position:relative; vertical-align:-2px; }',
      '.gd-bar .gd-tv:after { content:""; position:absolute; left:8px; top:3px; border-left:11px solid currentColor; border-top:7px solid transparent; border-bottom:7px solid transparent; }',
      '.gd-bar .gd-help { flex:1; min-width:0; text-align:right; padding-right:26px; color:var(--muted); font-size:26px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }',
      
      '.gd-cats .row-item { height:' + CATH + 'px; }',
      '.gd-chans .row-item { height:' + ROWH + 'px; }',
      '.gd-chans .row-item .gd-nm { font-size:32px; letter-spacing:1px; }',
      '.gd-chans .row-item.focused .gd-nm, .gd-chans .row-item.selected .gd-nm { font-weight:800; }',
      '.gd-chans .row-item .ctag { font-size:18px; padding:4px 8px; border-radius:6px; vertical-align:4px; margin-right:14px; }',
      '.gd-screen .gd-chans .row-item .gd-sub { font-size:27px; letter-spacing:1px; color:var(--muted); margin-top:10px; }',
      '.gd-screen .gd-chans .row-item .gd-pbar { height:6px; margin-top:12px; background:#4a1f73; border-radius:3px; overflow:hidden; }',
      '.gd-screen .gd-chans .row-item .gd-pbar > div { height:100%; background:var(--accent); }',
      /* thème Noir & Or : ligne dorée au focus → texte et barre sombres (le thème Diamant garde le texte clair) */
      'body:not(.lp-diamond) .gd-screen .gd-chans .row-item.focused .gd-sub { color:rgba(26,11,46,.75); }',
      'body:not(.lp-diamond) .gd-screen .gd-chans .row-item.focused .gd-pbar { background:rgba(26,11,46,.2); }',
      'body:not(.lp-diamond) .gd-screen .gd-chans .row-item.focused .gd-pbar > div { background:#1a0b2e; }',
      '.gd-chans .row-item .num { font-size:26px; }',
      '.gd-empty { position:absolute; left:0; right:0; top:0; padding:80px 40px; text-align:center; color:var(--muted); font-size:26px; line-height:1.5; }',
      '.gd-empty b { display:block; color:#fff; font-size:32px; margin-bottom:12px; }',
      /* grille de la chaîne survolée (panneau à droite, en-tête violet) */
      '.gd-sched { position:absolute; left:' + RIGHT.x + 'px; top:' + TOP + 'px; width:' + RIGHT.w + 'px; height:' + COLH + 'px; background:#150d20; border-radius:24px 0 0 0; overflow:hidden; display:flex; flex-direction:column; }',
      'body.lp-diamond .gd-sched { background:#1b1521; }',
      '.gd-sched .gd-ch { display:flex; align-items:center; gap:24px; padding:20px 28px; background:#4a1f73; flex:none; }',
      '.gd-sched .gd-ch .logo { width:128px; height:80px; border-radius:12px; background:#07040b; flex:0 0 128px; display:flex; align-items:center; justify-content:center; overflow:hidden; color:var(--muted); font-weight:800; }',
      '.gd-sched .gd-ch .logo img { max-width:112px; max-height:68px; }',
      '.gd-sched .gd-chname { flex:1; min-width:0; font-size:32px; font-weight:800; }',
      '.gd-sched .gd-chnum { color:var(--accent); font-size:26px; font-weight:800; white-space:nowrap; }',
      '.gd-sched .gd-list { flex:1; min-height:0; overflow:hidden; padding:20px 24px; }',
      '.gd-sched .gd-prog { padding:20px; border-radius:16px; margin-bottom:12px; }',
      '.gd-sched .gd-prog.cur { background:#261838; }',
      'body.lp-diamond .gd-sched .gd-prog.cur { background:#2b2232; }',
      '.gd-sched .gd-ptop { display:flex; align-items:center; }',
      '.gd-sched .gd-ph { color:var(--accent); font-size:26px; font-weight:700; white-space:nowrap; }',
      '.gd-sched .gd-badge { margin-left:20px; background:var(--accent); color:var(--on-accent); border-radius:8px; font-size:20px; font-weight:800; padding:4px 12px; letter-spacing:.5px; }',
      '.gd-sched .gd-pt { font-size:30px; margin-top:8px; }',
      '.gd-sched .gd-prog.cur .gd-pt { font-weight:800; }',
      '.gd-sched .gd-pd { color:var(--muted); font-size:24px; line-height:1.55; margin-top:8px; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; }',
      '.gd-sched .gd-prog.cur .gd-pd { -webkit-line-clamp:3; }',
      '.gd-sched .gd-pbar { height:8px; margin-top:18px; background:#4a1f73; border-radius:4px; overflow:hidden; }',
      '.gd-sched .gd-pbar > div { height:100%; background:var(--accent); }',
      '.gd-sched .gd-info { flex:1; display:flex; align-items:center; justify-content:center; text-align:center; padding:40px; color:var(--muted); font-size:28px; line-height:1.5; }',
      '.gd-sched .gd-foot { flex:none; padding:16px 28px 22px; color:var(--accent); font-size:24px; line-height:1.5; }'
    ].join('\n');
    document.head.appendChild(el('style#css-guide', { text: css }));
  }

  /* ------------------------------------------------------------------ Programmes */
  function currentIdx(list, now) {
    if (!list) return -1;
    for (var i = 0; i < list.length; i++) if (list[i].start <= now && now < list[i].end) return i;
    return -1;
  }
  function pctOf(p, now) {
    var d = Math.max(1, p.end - p.start);
    return Math.max(0, Math.min(100, (now - p.start) * 100 / d));
  }

  /** Guide connu pour la chaîne : liste (éventuellement vide) ou null s'il n'est pas encore chargé */
  function epgOf(ch) {
    var e = App.state.epg[ch.id];
    if (e) return e.list || [];
    if (failedAt[ch.id]) return [];
    return null;
  }
  function needsEpg(ch) {
    if (!ch || inflight[ch.id]) return false;
    var now = Date.now();
    var e = App.state.epg[ch.id];
    if (e && now - e.at < EPG_TTL) return false;
    if (!e && failedAt[ch.id] && now - failedAt[ch.id] < RETRY_MS) return false;
    return true;
  }

  var S = null;   // instance de l'écran affiché

  function render(params, entry) {
    injectCss();
    if (S) cleanup(S);
    var s = S = {
      data: null, byCat: {}, cats: [], catId: null, channels: [],
      queue: [], active: 0, flushTimer: null, clockTimer: null, redrawPending: false, schedCh: null, fsIdx: undefined, alive: true
    };
    var restore = (entry && entry.restore) || null;
    var sel = restore || App.state.guideSel || null;

    var root = el('div.lv-screen.gd-screen', { style: { position: 'absolute', left: '0', top: '0', right: '0', bottom: '0' } });
    root.appendChild(el('div.lv-bg'));
    var hdr = UI.header(T('gd_section'));
    // Comme Android : nom du groupe affiché à côté de « Guide TV »
    s.hdrCat = el('div.hcat.ellipsis');
    var sec = hdr.querySelector('.section');
    if (sec && sec.nextSibling) hdr.insertBefore(s.hdrCat, sec.nextSibling); else hdr.appendChild(s.hdrCat);
    root.appendChild(hdr);
    root.appendChild(window.LPRail('guide'));

    /* --- barre du haut : filtres rapides + passage au Direct */
    s.bar = el('div.gd-bar');

    /* --- colonne 1 : groupes */
    s.catList = new UI.VList({
      height: COLH, rowH: CATH, items: [],
      idOf: function (c) { return c.id; },
      render: function (c, i, st) { return UI.categoryRow(c.name, c.count, st); },
      onFocus: function (c) { selectCategory(c.id, false); },
      onSelect: function (c) { selectCategory(c.id, false); if (s.channels.length) Nav.focus(s.chanList); }
    });
    var catCol = el('div.panel.lv-col.gd-cats', { style: { left: CAT.x + 'px', width: CAT.w + 'px', top: TOP + 'px', height: COLH + 'px' } }, [s.catList.el]);

    /* --- colonne 2 : chaînes avec l'émission en cours */
    s.chanList = new UI.VList({
      height: COLH, rowH: ROWH, items: [],
      idOf: function (c) { return c.id; },
      render: function (c, i, st) { return guideRow(c, i, st); },
      empty: function () {
        if (s.catId === FAV_ID) return el('div.gd-empty', null, [el('b', { text: T('gd_no_fav') }), T('gd_no_fav_help')]);
        if (s.catId === RECENT_ID) return el('div.gd-empty', { text: T('gd_no_recent') });
        return el('div.gd-empty', { text: T('gd_no_channels') });
      },
      onFocus: function (c) { channelFocused(c); },
      onSelect: function (c, i) { play(i); },
      onLong: function (c) { toggleFav(c); }
    });
    var chanCol = el('div.panel.lv-col.lv-chans.gd-chans', { style: { left: CHN.x + 'px', width: CHN.w + 'px', top: TOP + 'px', height: COLH + 'px' } }, [s.chanList.el]);

    /* --- colonne 3 : grille de la chaîne survolée */
    s.sched = el('div.gd-sched');

    s.body = el('div', { style: { display: 'none' } }, [s.bar, catCol, chanCol, s.sched]);
    root.appendChild(s.body);
    s.msg = el('div', { style: { position: 'absolute', left: '0', right: '0', top: '110px', bottom: '0' } });
    root.appendChild(s.msg);
    s.root = root;
    renderSchedule(null);
    load(sel, restore);
    return root;
  }

  /* ------------------------------------------------------------------ Barre du haut */
  function renderBar() {
    var s = S;
    var focusedIdx = -1;
    var kids = s.bar.children;
    for (var i = 0; i < kids.length; i++) if (kids[i].classList.contains('focused')) focusedIdx = i;
    s.bar.innerHTML = '';
    var all = (s.data && s.data.items) ? s.data.items.length : 0;
    var favTab = UI.tab('★', T('gd_my_favorites'), favItems().length, s.catId === FAV_ID, function () { pickCategory(FAV_ID); });
    var allTab = UI.tab(null, T('gd_all'), all, s.catId === ALL_ID, function () { pickCategory(ALL_ID); });
    allTab.insertBefore(el('span.gd-tv'), allTab.firstChild);
    s.bar.appendChild(favTab);
    s.bar.appendChild(allTab);
    s.bar.appendChild(el('div.gd-help', { text: T('gd_help') }));
    s.bar.appendChild(UI.button(T('gd_watch_live'), '▶', { primary: true, onSelect: function () { App.go('live', {}, true); } }));
    if (focusedIdx >= 0 && s.bar.children[focusedIdx]) Nav.focus(s.bar.children[focusedIdx]);
  }

  /** Filtre choisi dans la barre du haut : on ouvre le groupe et on place la liste dessus */
  function pickCategory(id) {
    var s = S;
    for (var i = 0; i < s.cats.length; i++) if (s.cats[i].id === id) { s.catList.setIndex(i); break; }
    selectCategory(id, false);
  }

  /* ------------------------------------------------------------------ Données */
  function load(sel, restore) {
    var s = S;
    s.msg.innerHTML = '';
    s.msg.style.display = 'block';
    s.msg.appendChild(window.LPLoader(T('gd_loading_channels'), 'guide'));
    App.catalog('live').then(function (data) {
      if (!s.alive) return;
      loaded(data, sel, restore);
    }, function (e) {
      if (!s.alive) return;
      s.msg.innerHTML = '';
      var retry = UI.button(T('gd_retry'), '⟳', { primary: true, onSelect: function () { load(sel, restore); } });
      s.msg.appendChild(el('div', { style: { position: 'absolute', left: '0', right: '0', top: '0', bottom: '0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '34px' } }, [
        el('div.danger', { text: Net.friendly(e), style: { fontSize: '30px', textAlign: 'center', padding: '0 80px' } }),
        retry
      ]));
      Nav.focus(retry);
    });
  }

  function loaded(data, sel, restore) {
    var s = S;
    s.data = data;
    var items = (data && data.items) || [];
    if (!items.length) {
      s.msg.innerHTML = '';
      s.msg.appendChild(UI.message(T('gd_no_channels')));
      return;
    }
    var byCat = {};
    items.forEach(function (it) { (byCat[it.cat] || (byCat[it.cat] = [])).push(it); });
    s.byCat = byCat;
    // Comme Android : Favoris, Récemment regardés, Toutes les chaînes, puis les groupes
    var cats = [
      { id: FAV_ID, name: '★  ' + T('gd_favorites'), count: 0 },
      { id: RECENT_ID, name: '↺  ' + T('gd_recent'), count: recentItems(items).length },
      { id: ALL_ID, name: T('gd_all'), count: items.length }
    ];
    ((data && data.categories) || []).forEach(function (c) {
      var n = byCat[c.id] ? byCat[c.id].length : 0;
      if (n > 0) cats.push({ id: c.id, name: c.name, count: n });
    });
    s.cats = cats;
    updateFavCount();

    s.msg.style.display = 'none';
    s.body.style.display = 'block';

    var catIdx = 2;
    if (sel && sel.cat) for (var i = 0; i < cats.length; i++) if (cats[i].id === sel.cat) { catIdx = i; break; }
    s.catList.setItems(cats);
    s.catList.setIndex(catIdx);
    selectCategory(cats[catIdx].id, true);

    var chIdx = -1;
    if (sel && sel.id !== null && sel.id !== undefined) chIdx = indexOfId(s.channels, sel.id);
    if (chIdx >= 0) s.chanList.setIndex(chIdx);

    var focusCats = !s.channels.length || chIdx < 0 || !!(restore && restore.focus === 'cats');
    Nav.focus(focusCats ? s.catList : s.chanList);
    s.catList.redraw(); s.chanList.redraw();
    if (s.channels.length && chIdx >= 0) renderSchedule(s.chanList.item());

    // Les barres de progression avancent chaque minute (comme rememberNow() sur Android)
    s.clockTimer = setInterval(function () {
      if (!s.alive || !s.root.isConnected) return;
      s.chanList.redraw();          // redessine les lignes visibles → redemande les guides périmés
      if (s.schedCh) renderSchedule(s.schedCh);
    }, 60000);
  }

  function favItems() {
    var items = (S.data && S.data.items) || [];
    return items.filter(function (it) { return App.isFav(it); });
  }
  /** Chaînes récemment regardées (plein écran), la plus récente d'abord. */
  function recentItems(items) {
    var byId = {};
    items.forEach(function (it) { byId[it.id] = it; });
    var ids = (App.history && App.history.recentLive) ? App.history.recentLive() : [];
    return ids.map(function (id) { return byId[id]; }).filter(function (x) { return !!x; });
  }
  function updateFavCount() {
    for (var i = 0; i < S.cats.length; i++) if (S.cats[i].id === FAV_ID) { S.cats[i].count = favItems().length; return; }
  }
  function listFor(catId) {
    if (catId === FAV_ID) return favItems();
    if (catId === RECENT_ID) return recentItems(S.data.items);
    if (catId === ALL_ID) return S.data.items;
    return S.byCat[catId] || [];
  }

  function selectCategory(catId, force) {
    var s = S;
    if (!s.data || (!force && s.catId === catId)) return;
    s.catId = catId;
    s.catList.selectedId = catId;
    s.catList.redraw();
    s.channels = listFor(catId);
    s.queue = [];                    // les chaînes de l'ancienne catégorie ne sont plus visibles
    s.chanList.setItems(s.channels);
    var c = null;
    for (var i = 0; i < s.cats.length; i++) if (s.cats[i].id === catId) { c = s.cats[i]; break; }
    s.hdrCat.textContent = c ? String(c.name).replace(/^[★▶✦↺⟲]\s*/, '') : '';
    renderBar();
    renderSchedule(null);
    remember();
  }

  function indexOfId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return i;
    return -1;
  }

  function remember() {
    var s = S;
    var ch = s.chanList.item();
    App.state.guideSel = { cat: s.catId, id: ch ? ch.id : null };
  }

  /* ------------------------------------------------------------------ Guide des chaînes visibles
     La liste virtuelle ne dessine que les lignes à l'écran : chaque dessin programme une passe
     (après 250 ms sans défilement) qui ne demande le guide que des lignes réellement affichées. */
  function scheduleFlush() {
    var s = S;
    if (!s || !s.alive) return;
    clearTimeout(s.flushTimer);
    s.flushTimer = setTimeout(function () { flush(s); }, 250);
  }

  function flush(s) {
    if (!s.alive) return;
    var rows = s.chanList.el.children, want = [];
    for (var r = 0; r < rows.length; r++) {
      var i = parseInt(rows[r].getAttribute('data-i'), 10);
      if (isNaN(i)) continue;
      var ch = s.channels[i];
      if (ch && needsEpg(ch)) want.push(ch);
    }
    // la chaîne sélectionnée passe en premier
    var cur = s.chanList.item();
    want.sort(function (a, b) { return (cur && b.id === cur.id ? 1 : 0) - (cur && a.id === cur.id ? 1 : 0); });
    s.queue = want;                  // remplace la file : les lignes qui ont défilé hors écran sont oubliées
    pump(s);
  }

  function pump(s) {
    while (s.alive && s.active < MAX_PARALLEL && s.queue.length) {
      var ch = s.queue.shift();
      if (needsEpg(ch)) fetchEpg(s, ch);
    }
  }

  function fetchEpg(s, ch) {
    s.active++;
    inflight[ch.id] = true;
    App.epg(ch).then(function () { done(); }, function () { done(); });
    function done() {
      delete inflight[ch.id];
      if (App.state.epg[ch.id]) delete failedAt[ch.id]; else failedAt[ch.id] = Date.now();
      s.active--;
      if (!s.alive) return;
      if (s.schedCh && s.schedCh.id === ch.id) renderSchedule(ch);
      redrawSoon(s);
      pump(s);
    }
  }

  function redrawSoon(s) {
    if (s.redrawPending) return;
    s.redrawPending = true;
    setTimeout(function () {
      s.redrawPending = false;
      if (s.alive) s.chanList.redraw();
    }, 60);
  }

  /* ------------------------------------------------------------------ Lignes de chaîne */
  function logoBox(ch) {
    return el('div.logo', null, [ch.logo ? el('img', { src: ch.logo, onerror: function () { this.remove(); } }) : (U.splitTitle(ch.name).title || '?').slice(0, 2).toUpperCase()]);
  }

  /** Comme Android : logo, étiquette + nom, puis « 17:25  Titre » et la progression (ou « Programme non disponible ») */
  function guideRow(ch, i, st) {
    scheduleFlush();
    var now = Date.now();
    var list = epgOf(ch);
    var t = U.splitTitle(ch.name);
    var lines = [el('div.ellipsis', null, [t.tag ? el('span.ctag', { text: t.tag }) : null, el('span.gd-nm', { text: t.title })])];
    if (list === null) lines.push(el('div.gd-sub.ellipsis', { text: T('gd_loading_program') }));
    else {
      var ci = currentIdx(list, now);
      if (ci >= 0) {
        var cur = list[ci];
        lines.push(el('div.gd-sub.ellipsis', { text: U.hhmm(cur.start) + '   ' + (cur.title || '—') }));
        lines.push(el('div.gd-pbar', null, [el('div', { style: { width: pctOf(cur, now).toFixed(1) + '%' } })]));
      } else lines.push(el('div.gd-sub.ellipsis', { text: T('gd_program_unavailable') }));
    }
    var row = el('div.row-item' + (st.focused ? '.focused' : '') + (st.selected ? '.selected' : ''), null, [
      logoBox(ch),
      el('div', { style: { flex: '1', minWidth: '0' } }, lines),
      App.isFav(ch) ? el('span', { text: '★', style: { color: st.focused ? 'var(--on-accent)' : 'var(--accent)', fontSize: '28px' } }) : null,
      el('span.num', { text: String(i + 1) })
    ]);
    row.setAttribute('data-i', String(i));
    return row;
  }

  function channelFocused(ch) {
    if (!ch) return;
    remember();
    renderSchedule(ch);
  }

  function toggleFav(ch) {
    var s = S;
    if (!ch) return;
    App.toggleFav(ch);
    updateFavCount();
    s.catList.redraw();
    renderBar();
    if (s.catId === FAV_ID) {
      s.channels = favItems();
      s.chanList.setItems(s.channels, true);
      renderSchedule(s.chanList.item() || null);
    } else {
      s.chanList.redraw();
      if (s.schedCh && s.schedCh.id === ch.id) renderSchedule(ch);
    }
  }

  /** Regarder en plein écran, avec la liste du groupe pour zapper (comme l'écran Direct) */
  function play(i) {
    var s = S;
    if (!s.channels.length) return;
    i = Math.max(0, Math.min(i, s.channels.length - 1));
    var list = s.channels.map(function (c) { return { title: U.splitTitle(c.name).title, url: c.url, logo: c.logo, item: c }; });
    s.fsIdx = i;
    App.go('playback', { list: list, index: i, live: true });
  }

  /* ------------------------------------------------------------------ Grille de la chaîne survolée */
  function renderSchedule(ch) {
    var s = S;
    s.schedCh = ch;
    var box = s.sched;
    box.innerHTML = '';
    if (!ch) {
      box.appendChild(el('div.gd-info', null, [el('div', null, [
        el('div', { text: '▶', style: { fontSize: '64px', color: 'var(--accent)', marginBottom: '18px' } }),
        T('gd_choose_channel_program')
      ])]));
      return;
    }

    var idx = indexOfId(s.channels, ch.id);
    box.appendChild(el('div.gd-ch', null, [
      logoBox(ch),
      el('div.gd-chname.ellipsis', { text: U.splitTitle(ch.name).title }),
      idx >= 0 ? el('span.gd-chnum', { text: T('gd_channel_number', { n: idx + 1 }) }) : null
    ]));

    var list = epgOf(ch);
    if (list === null) {
      box.appendChild(el('div.gd-info', { text: T('gd_loading_program') }));
      scheduleFlush();               // chaîne choisie hors écran (ex. retour) : elle passe dans la prochaine passe
    } else {
      var now = Date.now();
      var upcoming = list.filter(function (p) { return p.end > now; });
      if (!upcoming.length) box.appendChild(el('div.gd-info', { text: T('gd_program_unavailable_channel') }));
      else {
        var wrap = el('div.gd-list');
        upcoming.slice(0, 8).forEach(function (p) {
          var isCur = p.start <= now && now < p.end;
          wrap.appendChild(el('div.gd-prog' + (isCur ? '.cur' : ''), null, [
            el('div.gd-ptop', null, [
              el('span.gd-ph', { text: U.hhmm(p.start) + ' – ' + U.hhmm(p.end) }),
              isCur ? el('span.gd-badge', { text: T('gd_on_now') }) : null
            ]),
            el('div.gd-pt.ellipsis', { text: p.title || '—' }),
            p.desc ? el('div.gd-pd', { text: p.desc }) : null,
            isCur ? el('div.gd-pbar', null, [el('div', { style: { width: pctOf(p, now).toFixed(1) + '%' } })]) : null
          ]));
        });
        box.appendChild(wrap);
      }
    }
    box.appendChild(el('div.gd-foot', { text: T('gd_schedule_help') }));
  }

  /* ------------------------------------------------------------------ Cycle de vie */
  function cleanup(s) {
    s.alive = false;
    s.queue = [];
    clearTimeout(s.flushTimer); clearInterval(s.clockTimer);
  }

  App.register('guide', {
    render: render,

    firstFocus: function () { return S && S.catList ? S.catList : null; },

    key: function (k) {
      var s = S;
      if (!s) return false;
      // Comme Android : depuis la liste des chaînes, Retour revient d'abord au groupe choisi
      if (k === 'back' && s.data && Nav.current === s.chanList) { Nav.focus(s.catList); return true; }
      if (!s.data || !s.channels) return false;
      if (k === 'chup' || k === 'chdown') {
        if (!s.channels.length) return true;
        if (Nav.current !== s.chanList) Nav.focus(s.chanList);
        s.chanList.key(k === 'chup' ? 'pageup' : 'pagedown');
        return true;
      }
      if (k === 'play' || k === 'playpause') {
        if (s.channels.length) play(s.chanList.index);
        return true;
      }
      return false;
    },

    saveState: function () {
      var s = S;
      if (!s) return null;
      var ch = s.chanList ? s.chanList.item() : null;
      var st = { cat: s.catId, id: ch ? ch.id : null, focus: Nav.current === s.catList ? 'cats' : 'channels' };
      // retour du plein écran : on retrouve la chaîne regardée
      if (s.fsIdx !== undefined && s.channels[s.fsIdx]) { st.id = s.channels[s.fsIdx].id; st.focus = 'channels'; }
      App.state.guideSel = { cat: st.cat, id: st.id };
      return st;
    },

    leave: function () {
      var s = S;
      if (!s) return;
      cleanup(s);
      S = null;
    }
  });
})();

;
/* Life Player · écran « Replay » (rattrapage Xtream) : filtres en haut, chaînes avec replay,
   jours puis émissions passées, fiche de l'émission. OK sur une émission : lecture depuis le début.
   Compatible télés Samsung 2018+ (Chromium 56) : pas de ?. ni ??, pas d'async/await, pas de ...objet. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      rp_title: 'Replay',
      rp_loading_channels: 'Chargement des chaînes…',
      rp_m3u: 'Le replay n\'est pas disponible avec une liste M3U.\nIl faut un abonnement Xtream (serveur, identifiant et mot de passe) qui propose le replay.',
      rp_no_channels: 'Votre abonnement ne propose aucune chaîne en replay.',
      rp_my_favorites: 'Mes favoris',
      rp_all_channels: 'Toutes les chaînes',
      rp_watch_live: 'Voir en direct',
      rp_count_one: '{n} chaîne avec replay',
      rp_count_many: '{n} chaînes avec replay',
      rp_days_back_one: 'jusqu\'à {n} jour en arrière',
      rp_days_back_many: 'jusqu\'à {n} jours en arrière',
      rp_now: 'Maintenant {t}',
      rp_help: 'OK : regarder depuis le début   ·   Appui long : favori',
      rp_no_fav: 'Aucune chaîne replay\nen favori',
      rp_no_fav_help: 'Appui long sur OK sur une chaîne\npour l\'ajouter.',
      rp_choose_channel: 'Choisissez une chaîne avec OK\npour voir ses émissions en replay.',
      rp_loading: 'Chargement du replay…',
      rp_no_programs: 'Aucune émission en replay pour cette chaîne.',
      rp_days_one: 'Replay sur {n} jour',
      rp_days_many: 'Replay sur {n} jours',
      rp_pick_channel: 'Choisissez une chaîne',
      rp_hover: 'Survolez une émission pour voir sa fiche',
      rp_minutes: '{n} min',
      rp_no_desc: 'Pas de description pour cette émission.',
      rp_watch_from_start: 'OK : regarder depuis le début',
      rp_today: 'Aujourd\'hui',
      rp_yesterday: 'Hier',
      rp_weekdays: 'Dim,Lun,Mar,Mer,Jeu,Ven,Sam'
    },
    en: {
      rp_title: 'Replay',
      rp_loading_channels: 'Loading channels…',
      rp_m3u: 'Replay is not available with an M3U playlist.\nIt needs an Xtream subscription (server, username and password) that offers replay.',
      rp_no_channels: 'Your subscription doesn\'t include any replay channels.',
      rp_my_favorites: 'My favorites',
      rp_all_channels: 'All channels',
      rp_watch_live: 'Watch live',
      rp_count_one: '{n} channel with replay',
      rp_count_many: '{n} channels with replay',
      rp_days_back_one: 'up to {n} day back',
      rp_days_back_many: 'up to {n} days back',
      rp_now: 'Now {t}',
      rp_help: 'OK: watch from the start   ·   Long press: favorite',
      rp_no_fav: 'No favorite\nreplay channels',
      rp_no_fav_help: 'Long press OK on a channel\nto add it.',
      rp_choose_channel: 'Select a channel with OK\nto see its replay programs.',
      rp_loading: 'Loading replay…',
      rp_no_programs: 'No replay programs for this channel.',
      rp_days_one: 'Replay: {n} day',
      rp_days_many: 'Replay: {n} days',
      rp_pick_channel: 'Select a channel',
      rp_hover: 'Highlight a program to see its details',
      rp_minutes: '{n} min',
      rp_no_desc: 'No description for this program.',
      rp_watch_from_start: 'OK: watch from the start',
      rp_today: 'Today',
      rp_yesterday: 'Yesterday',
      rp_weekdays: 'Sun,Mon,Tue,Wed,Thu,Fri,Sat'
    }
  });

  /* ------------------------------------------------------------------ Fournisseur : replay Xtream */
  var DAY = 24 * 3600000;
  var cache = {};                 // id chaîne → { at, list }
  var memo = { chId: null };      // dernière chaîne choisie (comme vm.replayChannel sur Android)

  function normServer(s) {
    s = String(s || '').trim().replace(/\/+$/, '');
    if (!/^https?:\/\//i.test(s)) s = 'http://' + s;
    return s;
  }

  /** Source Xtream utilisable (un lien M3U get.php est converti), sinon null. */
  function xtreamSource(source) {
    var s = Api.resolve(source);
    return s && s.type === 'xtream' ? s : null;
  }

  /** Émissions passées regardables d'une chaîne (plus récentes d'abord), avec leur lien timeshift. */
  function replayFor(source, channel) {
    var src = xtreamSource(source);
    if (!src || !channel || !(channel.archive > 0)) return Promise.resolve([]);
    var c = cache[channel.id];
    if (c && Date.now() - c.at < 5 * 60000) return Promise.resolve(c.list);
    var server = normServer(src.server), user = String(src.user).trim(), pass = String(src.pass).trim();
    var url = server + '/player_api.php?username=' + encodeURIComponent(user) + '&password=' + encodeURIComponent(pass) +
      '&action=get_simple_data_table&stream_id=' + encodeURIComponent(channel.id);
    return Net.json(url, { timeout: 60000 }).then(function (r) {
      var listings = (r && r.epg_listings) || [];
      var now = Date.now(), from = now - channel.archive * DAY, out = [];
      for (var i = 0; i < listings.length; i++) {
        var e = listings[i];
        if (!e) continue;
        if (e.has_archive !== undefined && e.has_archive !== null && String(e.has_archive) === '0') continue;
        var start = Number(e.start_timestamp) * 1000;
        var endRaw = e.stop_timestamp ? e.stop_timestamp : e.end_timestamp;
        var end = Number(endRaw) * 1000;
        if (!start || !end || isNaN(start) || isNaN(end)) continue;
        if (end > now || start < from) continue;
        // Le serveur attend l'heure de début dans son propre fuseau : on reprend son texte « 2026-11-29 14:00:00 ».
        var raw = String(e.start || '');
        if (raw.length < 16) continue;
        var startTag = raw.substring(0, 10) + ':' + raw.substring(11, 13) + '-' + raw.substring(14, 16);
        var minutes = Math.max(1, Math.floor((end - start) / 60000));
        out.push({
          title: U.b64decode(e.title || ''),
          desc: U.b64decode(e.description || ''),
          start: start, end: end,
          url: server + '/timeshift/' + user + '/' + pass + '/' + minutes + '/' + startTag + '/' + channel.id + '.ts'
        });
      }
      out.sort(function (a, b) { return b.start - a.start; });
      cache[channel.id] = { at: Date.now(), list: out };
      var ks = Object.keys(cache); if (ks.length > 30) delete cache[ks[0]];   // mémoire limitée
      return out;
    });
  }

  /* ------------------------------------------------------------------ Dates */
  function dayStart(ms) { var d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); }

  /** « Aujourd'hui », « Hier », sinon « Ven 27 ». */
  function dayLabel(day) {
    var diff = Math.round((dayStart(Date.now()) - day) / DAY);
    if (diff === 0) return T('rp_today');
    if (diff === 1) return T('rp_yesterday');
    var d = new Date(day);
    return T('rp_weekdays').split(',')[d.getDay()] + ' ' + d.getDate();
  }

  function plural(base, n) { return T(base + (n > 1 ? '_many' : '_one'), { n: n }); }

  /* ------------------------------------------------------------------ Mise en page (1920 × 1080) */
  var M = 24, BAR_TOP = 124, INFO_TOP = 232, TOP = 290, BOTTOM = 1080 - M;
  var COLH = BOTTOM - TOP;                          // 794
  var PAD = 12;
  var L = 122 + M;                                 // place pour la barre d'icônes
  var CHN = { x: L, w: 560 };
  var PRG = { x: CHN.x + CHN.w + M, w: 660 };      // comme Android : chaînes 300 dp, émissions 360 dp
  var DET = { x: PRG.x + PRG.w + M };               // 1272
  DET.w = 1920 - M - DET.x;                         // 624
  var DAYS_H = 84;
  var CHN_LISTH = COLH - PAD * 2;                   // 770
  var PRG_LISTH = COLH - PAD * 2 - DAYS_H - 10;     // 680

  function injectCss() {
    if (document.getElementById('css-replay')) return;
    var css = [
      '.rp-bar { position:absolute; left:' + L + 'px; right:' + M + 'px; top:' + BAR_TOP + 'px; height:92px; display:flex; align-items:center; }',
      '.rp-bar > * + * { margin-left:18px; }',
      '.rp-bar .rp-sp { flex:1; }',
      '.rp-info { position:absolute; left:' + (L + 6) + 'px; right:' + M + 'px; top:' + INFO_TOP + 'px; height:40px; line-height:40px; color:var(--muted); font-size:25px; white-space:pre; overflow:hidden; text-overflow:ellipsis; }',
      '.rp-col { position:absolute; top:' + TOP + 'px; height:' + COLH + 'px; padding:' + PAD + 'px; }',
      '.rp-empty { position:absolute; left:0; right:0; top:0; bottom:0; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:30px; white-space:pre-line; }',
      '.rp-empty .rp-heart { font-size:80px; color:var(--accent); line-height:1.1; }',
      '.rp-empty .rp-t1 { font-size:28px; font-weight:700; margin-top:10px; }',
      '.rp-empty .rp-t2 { font-size:22px; color:var(--muted); margin-top:10px; line-height:1.4; }',
      '.rp-msg { position:absolute; left:0; right:0; top:0; bottom:0; display:flex; align-items:center; justify-content:center; text-align:center; padding:40px; color:var(--muted); font-size:26px; line-height:1.5; white-space:pre-line; }',
      '.rp-msg.danger { color:var(--danger); }',
      '.rp-days { height:' + DAYS_H + 'px; margin-bottom:10px; white-space:nowrap; overflow:hidden; padding:6px 4px; }',
      '.rp-day { display:inline-block; vertical-align:middle; margin-right:8px; padding:12px 30px; border-radius:16px; font-size:30px; font-weight:500; border:3px solid transparent; color:#d9cfe6; }',
      '.rp-day.selected { background:#4a1f73; color:#fff; font-weight:800; }',
      '.rp-day.focused { background:linear-gradient(180deg, #f8e7b0 0%, #e2b85a 48%, #f2ad25 52%, #b07a22 100%); color:var(--on-accent); font-weight:800; border-color:#fff; }',
      '.rp-prow { display:flex; align-items:center; padding:0 18px; border-radius:12px; }',
      '.rp-prow .rp-time { flex:0 0 205px; color:var(--accent); font-size:24px; font-weight:700; }',
      '.rp-prow .rp-ptitle { flex:1; min-width:0; font-size:28px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }',
      '.rp-prow.focused { background:var(--accent); color:var(--on-accent); }',
      /* lignes de chaîne comme Android : nom seul, plus grandes */
      '.rp-chans .row-item { height:88px; }',
      '.rp-chans .row-item > div > .ellipsis { font-size:30px; }',
      '.rp-chans .row-item .ctag { font-size:18px; padding:4px 8px; border-radius:6px; vertical-align:4px; margin-right:16px; }',
      '.rp-chans .row-item .num { font-size:26px; }',
      
      
      '.rp-prow.focused .rp-time { color:var(--on-accent); }',
      '.rp-prow.focused .rp-ptitle { font-weight:700; }',
      '.rp-det { position:absolute; left:' + DET.x + 'px; top:' + TOP + 'px; width:' + DET.w + 'px; height:' + COLH + 'px; padding:28px; }',
      '.rp-det .rp-ch { display:flex; align-items:center; margin-bottom:22px; }',
      '.rp-det .rp-ch .logo { width:160px; height:100px; flex:0 0 160px; border-radius:12px; background:#000; display:flex; align-items:center; justify-content:center; overflow:hidden; color:var(--muted); font-weight:800; margin-right:20px; }',
      '.rp-det .rp-ch .logo img { max-width:144px; max-height:88px; }',
      '.rp-det .rp-chname { font-size:32px; font-weight:800; }',
      '.rp-det .rp-chsub { font-size:24px; color:var(--muted); margin-top:4px; }',
      '.rp-det .rp-hint { position:absolute; left:28px; right:28px; top:150px; bottom:28px; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; color:var(--muted); font-size:28px; }',
      '.rp-det .rp-badge { width:110px; height:110px; border-radius:50%; border:5px solid var(--accent); color:var(--accent); background:rgba(26,11,46,.85); display:flex; align-items:center; justify-content:center; font-size:48px; margin-bottom:22px; }',
      '.rp-det .rp-ttl { font-size:40px; font-weight:800; color:var(--accent); line-height:1.25; max-height:86px; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; }',
      '.rp-det .rp-chips { margin-top:16px; }',
      '.rp-det .rp-chips .chip { margin-right:12px; font-size:24px; padding:6px 16px; }',
      '.rp-det .rp-hours { font-size:32px; font-weight:700; margin-top:16px; }',
      '.rp-det .rp-desc { font-size:28px; line-height:1.5; margin-top:16px; color:rgba(255,255,255,.9); max-height:300px; overflow:hidden; display:-webkit-box; -webkit-line-clamp:9; -webkit-box-orient:vertical; }',
      '.rp-det .rp-desc.none { color:var(--muted); }',
      '.rp-det .rp-go { position:absolute; left:28px; right:28px; bottom:26px; color:var(--accent); font-size:26px; font-weight:600; }'
    ].join('\n');
    document.head.appendChild(el('style#css-replay', { text: css }));
  }

  /* ------------------------------------------------------------------ Barre des jours (zone horizontale) */
  function DayBar(o) {
    var self = this;
    var root = el('div.rp-days');
    var items = [], index = 0, focused = false;
    this.el = root;

    function draw() {
      root.innerHTML = '';
      var cur = null;
      for (var i = 0; i < items.length; i++) {
        var d = el('span.rp-day' + (i === index ? (focused ? '.focused' : '.selected') : ''), { text: dayLabel(items[i]) });
        if (i === index) cur = d;
        root.appendChild(d);
      }
      if (cur) {
        var left = cur.offsetLeft - root.offsetLeft, w = root.clientWidth;
        if (left + cur.offsetWidth > root.scrollLeft + w) root.scrollLeft = left + cur.offsetWidth - w + 20;
        else if (left < root.scrollLeft) root.scrollLeft = Math.max(0, left - 20);
      }
    }
    this.setItems = function (list, i) { items = list || []; index = Math.max(0, Math.min(i || 0, items.length - 1)); root.scrollLeft = 0; draw(); };
    this.redraw = draw;
    Object.defineProperty(this, 'index', { get: function () { return index; } });
    this.rect = function () { return root.getBoundingClientRect(); };
    this.focus = function () { focused = true; draw(); };
    this.blur = function () { focused = false; draw(); };
    this.key = function (k) {
      if (!items.length) return false;
      if (k === 'left') { if (index <= 0) return false; index--; draw(); o.onChange(index); return true; }
      if (k === 'right') { if (index >= items.length - 1) return false; index++; draw(); o.onChange(index); return true; }
      if (k === 'enter') { if (o.onEnter) o.onEnter(index); return true; }
      return false;
    };
    Nav.register(self);
  }

  /* ------------------------------------------------------------------ Écran */
  var S = null;

  function render(params, entry) {
    injectCss();
    if (S) cleanup(S);
    var s = S = {
      alive: true, all: [], channels: [], onlyFav: false, selected: null, programs: null, progErr: null,
      days: [], dayIdx: 0, focusedProg: null, tok: 0, tick: null
    };
    var restore = (entry && entry.restore) || null;

    var root = el('div.rp-screen', { style: { position: 'absolute', left: '0', top: '0', right: '0', bottom: '0' } });
    root.appendChild(UI.header(T('rp_title')));
    root.appendChild(window.LPRail('replay'));
    root.classList.add('lp-dark');
    s.root = root;

    s.msg = el('div', { style: { position: 'absolute', left: '0', right: '0', top: '110px', bottom: '0' } });
    root.appendChild(s.msg);
    s.body = el('div', { style: { display: 'none' } });
    root.appendChild(s.body);

    if (!xtreamSource(App.state.source)) {
      s.msg.appendChild(el('div.rp-msg', { text: T('rp_m3u') }));
      return root;
    }
    s.msg.appendChild(window.LPLoader(T('rp_loading_channels'), 'replay'));
    buildBody(s);

    App.catalog('live').then(function (data) {
      if (!s.alive) return;
      loaded(s, data, restore);
    }, function (e) {
      if (!s.alive) return;
      s.msg.innerHTML = '';
      s.msg.appendChild(el('div.rp-msg.danger', { text: Net.friendly(e) }));
    });
    return root;
  }

  function buildBody(s) {
    /* --- barre du haut : filtres + direct */
    s.favTab = UI.tab('★', T('rp_my_favorites'), 0, false, function () { setFilter(true); });
    s.allTab = UI.tab('📺', T('rp_all_channels'), 0, true, function () { setFilter(false); });
    s.liveBtn = UI.button(T('rp_watch_live'), '▶', { primary: true, onSelect: watchLive });
    s.body.appendChild(el('div.rp-bar', null, [s.favTab, s.allTab, el('div.rp-sp'), s.liveBtn]));
    s.info = el('div.rp-info');
    s.body.appendChild(s.info);

    /* --- colonne 1 : chaînes avec replay */
    s.chanList = new UI.VList({
      height: CHN_LISTH, rowH: 104, items: [],
      idOf: function (c) { return c.id; },
      render: function (c, i, st) {
        return UI.channelRow(c, i, st, { fav: App.isFav(c) });
      },
      empty: function () {
        return el('div.rp-empty', null, [
          el('div.rp-heart', { text: '♡' }),
          el('div.rp-t1', { text: T('rp_no_fav') }),
          el('div.rp-t2', { text: T('rp_no_fav_help') })
        ]);
      },
      onSelect: function (c) { selectChannel(c, null); },
      onLong: function (c) { toggleFav(c); }
    });
    s.body.appendChild(el('div.panel.rp-col.rp-chans', { style: { left: CHN.x + 'px', width: CHN.w + 'px' } }, [s.chanList.el]));

    /* --- colonne 2 : jours + émissions */
    s.dayBar = new DayBar({
      onChange: function (i) { setDay(i); },
      onEnter: function () { if (s.progList.items.length) Nav.focus(s.progList); }
    });
    s.progList = new UI.VList({
      height: PRG_LISTH, rowH: 88, items: [],
      render: function (p, i, st) {
        return el('div.rp-prow' + (st.focused ? '.focused' : ''), null, [
          el('span.rp-time', { text: U.hhmm(p.start) + ' – ' + U.hhmm(p.end) }),
          el('span.rp-ptitle', { text: p.title || '—' })
        ]);
      },
      onFocus: function (p) { s.focusedProg = p; renderDetails(); },
      onSelect: function (p) { play(p); }
    });
    s.progMsg = el('div.rp-msg');
    s.progWrap = el('div', null, [s.dayBar.el, s.progList.el]);
    s.body.appendChild(el('div.panel.rp-col', { style: { left: PRG.x + 'px', width: PRG.w + 'px' } }, [s.progWrap, s.progMsg]));

    /* --- colonne 3 : fiche */
    s.det = el('div.panel.rp-det');
    s.body.appendChild(s.det);
  }

  /* ------------------------------------------------------------------ Données */
  function loaded(s, data, restore) {
    var items = (data && data.items) || [];
    s.all = items.filter(function (c) { return c.archive > 0; });
    if (!s.all.length) {
      s.msg.innerHTML = '';
      s.msg.appendChild(el('div.rp-msg', { text: T('rp_no_channels') }));
      return;
    }
    s.maxDays = 0;
    s.all.forEach(function (c) { if (c.archive > s.maxDays) s.maxDays = c.archive; });
    s.msg.style.display = 'none';
    s.body.style.display = 'block';

    s.onlyFav = !!(restore && restore.fav);
    applyFilter(restore ? restore.focusId : memo.chId);

    var selId = restore ? restore.chId : memo.chId;
    var sel = null;
    for (var i = 0; i < s.channels.length; i++) if (s.channels[i].id === selId) { sel = s.channels[i]; break; }
    renderProgCol();
    renderDetails();
    Nav.focus(s.chanList);

    if (sel) {
      selectChannel(sel, function () {
        if (!restore) return;
        if (restore.day) for (var d = 0; d < s.days.length; d++) if (s.days[d] === restore.day) { setDay(d); s.dayBar.setItems(s.days, d); break; }
        if (restore.progIdx >= 0 && restore.progIdx < s.progList.items.length) s.progList.setIndex(restore.progIdx);
        if (restore.focus === 'progs' && s.progList.items.length) Nav.focus(s.progList);
        else if (restore.focus === 'days' && s.days.length) Nav.focus(s.dayBar);
      });
    }

    s.tick = setInterval(function () {
      if (!s.alive || !s.root.isConnected) return;
      renderInfo();
    }, 30000);
  }

  function favCount() {
    var n = 0;
    S.all.forEach(function (c) { if (App.isFav(c)) n++; });
    return n;
  }

  /** Recalcule la liste visible (favoris d'abord, comme sur Android) en gardant la chaîne focusId en place. */
  function applyFilter(focusId) {
    var s = S;
    var favs = [], others = [];
    s.all.forEach(function (c) { (App.isFav(c) ? favs : others).push(c); });
    s.channels = s.onlyFav ? favs : favs.concat(others);
    s.chanList.setItems(s.channels);
    if (focusId !== undefined && focusId !== null) {
      for (var i = 0; i < s.channels.length; i++) if (s.channels[i].id === focusId) { s.chanList.setIndex(i); break; }
    }
    // chaîne choisie absente du filtre : plus de sélection (comme Android)
    if (s.selected && s.channels.indexOf(s.selected) < 0) {
      s.selected = null; s.programs = null; s.progErr = null; s.focusedProg = null; s.tok++;
      s.chanList.selectedId = undefined;
      renderProgCol(); renderDetails();
    }
    s.chanList.redraw();
    updateTabs();
    renderInfo();
  }

  function updateTabs() {
    var s = S;
    s.favTab.classList.toggle('selected', s.onlyFav);
    s.allTab.classList.toggle('selected', !s.onlyFav);
    var fc = s.favTab.querySelector('.count'), ac = s.allTab.querySelector('.count');
    if (fc) fc.textContent = String(favCount());
    if (ac) ac.textContent = String(s.all.length);
  }

  function renderInfo() {
    var s = S;
    if (!s || !s.info) return;
    s.info.textContent = plural('rp_count', s.channels.length) + '  ·  ' + plural('rp_days_back', s.maxDays) + '  ·  ' +
      T('rp_now', { t: U.hhmm(Date.now()) }) + '      ' + T('rp_help');
  }

  function setFilter(onlyFav) {
    var s = S;
    if (s.onlyFav === onlyFav) return;
    s.onlyFav = onlyFav;
    var cur = s.chanList.item();
    applyFilter(cur ? cur.id : null);
  }

  function toggleFav(c) {
    var s = S;
    if (!c) return;
    App.toggleFav(c);
    applyFilter(c.id);
    if (s.selected) renderDetails();
  }

  /* ------------------------------------------------------------------ Chaîne choisie → émissions */
  function selectChannel(ch, after) {
    var s = S;
    if (!ch) return;
    if (s.selected === ch && s.programs && !s.progErr) { if (s.progList.items.length) Nav.focus(s.dayBar); return; }
    s.selected = ch;
    memo.chId = ch.id;
    s.chanList.selectedId = ch.id;
    s.chanList.redraw();
    s.programs = null; s.progErr = null; s.days = []; s.dayIdx = 0; s.focusedProg = null;
    renderProgCol();
    renderDetails();
    var tok = ++s.tok;
    replayFor(App.state.source, ch).then(function (list) {
      if (!s.alive || tok !== s.tok) return;
      s.programs = list;
      var seen = {}, days = [];
      list.forEach(function (p) { var d = dayStart(p.start); if (!seen[d]) { seen[d] = []; days.push(d); } seen[d].push(p); });
      days.sort(function (a, b) { return b - a; });
      s.byDay = seen;
      s.days = days;
      s.dayBar.setItems(days, 0);
      setDay(0);
      renderProgCol();
      if (after) after();
    }, function (e) {
      if (!s.alive || tok !== s.tok) return;
      s.programs = [];
      s.progErr = Net.friendly(e);
      renderProgCol();
    });
  }

  function setDay(i) {
    var s = S;
    s.dayIdx = i;
    var d = s.days[i];
    s.progList.setItems(d !== undefined ? (s.byDay[d] || []) : []);
    s.focusedProg = null;
    renderDetails();
  }

  function renderProgCol() {
    var s = S;
    var text = null, danger = false;
    if (!s.selected) text = T('rp_choose_channel');
    else if (s.programs === null) text = T('rp_loading');
    else if (s.progErr) { text = s.progErr; danger = true; }
    else if (!s.programs.length) text = T('rp_no_programs');
    if (text) {
      s.progMsg.textContent = text;
      s.progMsg.className = 'rp-msg' + (danger ? ' danger' : '');
      s.progMsg.style.display = '';
      s.progWrap.style.display = 'none';
      if (Nav.current === s.progList || Nav.current === s.dayBar) Nav.focus(s.chanList);
    } else {
      s.progMsg.style.display = 'none';
      s.progWrap.style.display = '';
      s.dayBar.redraw();
    }
  }

  /* ------------------------------------------------------------------ Fiche */
  function renderDetails() {
    var s = S;
    var box = s.det, ch = s.selected, p = s.focusedProg;
    box.innerHTML = '';
    if (ch) {
      box.appendChild(el('div.rp-ch', null, [
        el('div.logo', null, [ch.logo ? el('img', { src: ch.logo, onerror: function () { this.remove(); } }) : (ch.name || '?').slice(0, 2).toUpperCase()]),
        el('div', { style: { flex: '1', minWidth: '0' } }, [
          el('div.rp-chname.ellipsis', { text: U.splitTitle(ch.name).title }),
          el('div.rp-chsub', { text: plural('rp_days', ch.archive) })
        ]),
        App.isFav(ch) ? el('span.accent', { text: '★', style: { fontSize: '32px', marginLeft: '12px' } }) : null
      ]));
    }
    if (!p) {
      box.appendChild(el('div.rp-hint', { style: ch ? null : { top: '28px' } }, [
        el('div.rp-badge', { text: '▶' }),
        el('div', { text: ch ? T('rp_hover') : T('rp_pick_channel') })
      ]));
      return;
    }
    var mins = Math.max(1, Math.floor((p.end - p.start) / 60000));
    box.appendChild(el('div.rp-ttl', { text: p.title || '—' }));
    box.appendChild(el('div.rp-chips', null, [UI.chip(T('rp_minutes', { n: mins }), true), UI.chip(dayLabel(dayStart(p.start)))]));
    box.appendChild(el('div.rp-hours', { text: U.hhmm(p.start) + ' – ' + U.hhmm(p.end) }));
    box.appendChild(el('div.rp-desc' + (p.desc ? '' : '.none'), { text: p.desc || T('rp_no_desc') }));
    box.appendChild(el('div.rp-go', { text: T('rp_watch_from_start') }));
  }

  /* ------------------------------------------------------------------ Actions */
  function play(p) {
    var s = S;
    var ch = s.selected;
    if (!p || !ch) return;
    App.go('playback', { list: [{ title: U.splitTitle(ch.name).title + ' · ' + (p.title || ''), url: p.url, logo: ch.logo }], index: 0, live: false });
  }

  function watchLive() {
    var s = S;
    if (s.selected) App.state.liveSel = { cat: '__all', id: s.selected.id };
    App.go('live', {}, true);
  }

  /* ------------------------------------------------------------------ Cycle de vie */
  function cleanup(s) {
    s.alive = false;
    s.tok++;
    clearInterval(s.tick);
  }

  App.register('replay', {
    render: render,

    firstFocus: function () { return null; },

    key: function (k) {
      var s = S;
      if (!s || !s.alive) return false;
      if ((k === 'play' || k === 'playpause') && Nav.current === s.progList) { play(s.progList.item()); return true; }
      return false;
    },

    saveState: function () {
      var s = S;
      if (!s || !s.chanList) return null;
      var cur = s.chanList.item();
      var focus = Nav.current === s.progList ? 'progs' : Nav.current === s.dayBar ? 'days' : 'channels';
      return {
        fav: s.onlyFav,
        focusId: cur ? cur.id : null,
        chId: s.selected ? s.selected.id : null,
        day: s.days[s.dayIdx] || null,
        progIdx: s.progList ? s.progList.index : -1,
        focus: focus
      };
    },

    leave: function () {
      if (!S) return;
      cleanup(S);
      S = null;
    }
  });
})();

;
/* Life Player · écran « Radio » : zones (favoris, France, Maghreb…), genres, radios et lecture en cours.
   Annuaire public et gratuit Radio Browser (radio-browser.info), plusieurs serveurs miroirs en cas de panne.
   OK écoute la radio, appui long l'ajoute aux favoris. Le son continue pendant qu'on parcourt la liste.
   Compatible télés Samsung 2018+ (Chromium 56) : pas de ?. ni ??, pas d'async/await, pas de ...objet. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      ra_title: 'Radio',
      ra_favorites: 'Favoris',
      ra_region_france: 'France',
      ra_region_maghreb: 'Maghreb',
      ra_region_belgium_switzerland: 'Belgique · Suisse',
      ra_region_world: 'Monde',
      ra_genre_news: 'Info & débats',
      ra_genre_hits: 'Hits & pop',
      ra_genre_dance: 'Dance & électro',
      ra_genre_urban: 'Rap & RnB',
      ra_genre_rock: 'Rock',
      ra_genre_retro: 'Années 80 · 90',
      ra_genre_jazz: 'Jazz, soul & funk',
      ra_genre_classical: 'Classique',
      ra_genre_world_music: 'Musiques du monde',
      ra_genre_other: 'Autres',
      ra_err_unreachable: 'Les radios ne sont pas disponibles pour le moment. Réessayez dans quelques minutes.',
      ra_err_directory: 'Les radios ne sont pas disponibles pour le moment. Réessayez dans quelques minutes.',
      ra_live_tv: 'TV en direct',
      ra_pause: 'Pause',
      ra_listen: 'Écouter',
      ra_favorite_count_one: '{n} radio en favori',
      ra_favorite_count_other: '{n} radios en favori',
      ra_count_region: '{n} radios · {region}',
      ra_help: 'OK : écouter   ·   Appui long : favori   ·   Le son continue pendant que vous naviguez',
      ra_genres: 'Genres',
      ra_stations: 'Radios',
      ra_all_stations: 'Toutes les radios',
      ra_loading: 'Chargement des radios…',
      ra_empty: 'Aucune radio ici.',
      ra_no_favorites: 'Aucune radio en favori',
      ra_no_favorites_hint: 'Choisissez France, Maghreb…\npuis appui long sur OK sur une radio.',
      ra_choose: 'Choisissez une radio',
      ra_choose_hint: 'OK pour l\'écouter',
      ra_status_offline: 'Hors ligne',
      ra_status_connecting: 'Connexion…',
      ra_status_live: '● En direct',
      ra_status_paused: 'En pause',
      ra_error_not_responding: 'Cette radio ne répond pas pour le moment.\nEssayez-en une autre.',
      ra_fav_added: '♥ {name} ajoutée aux radios favorites',
      ra_fav_removed: '{name} retirée des radios favorites'
    },
    en: {
      ra_title: 'Radio',
      ra_favorites: 'Favorites',
      ra_region_france: 'France',
      ra_region_maghreb: 'Maghreb',
      ra_region_belgium_switzerland: 'Belgium · Switzerland',
      ra_region_world: 'World',
      ra_genre_news: 'News & talk',
      ra_genre_hits: 'Hits & pop',
      ra_genre_dance: 'Dance & electro',
      ra_genre_urban: 'Rap & R&B',
      ra_genre_rock: 'Rock',
      ra_genre_retro: '80s · 90s',
      ra_genre_jazz: 'Jazz, soul & funk',
      ra_genre_classical: 'Classical',
      ra_genre_world_music: 'World music',
      ra_genre_other: 'Other',
      ra_err_unreachable: 'Radio stations aren\'t available right now. Try again in a few minutes.',
      ra_err_directory: 'Radio stations aren\'t available right now. Try again in a few minutes.',
      ra_live_tv: 'Live TV',
      ra_pause: 'Pause',
      ra_listen: 'Listen',
      ra_favorite_count_one: '{n} favorite station',
      ra_favorite_count_other: '{n} favorite stations',
      ra_count_region: '{n} stations · {region}',
      ra_help: 'OK: listen   ·   Long press: favorite   ·   Sound keeps playing while you browse',
      ra_genres: 'Genres',
      ra_stations: 'Stations',
      ra_all_stations: 'All stations',
      ra_loading: 'Loading stations…',
      ra_empty: 'No stations here.',
      ra_no_favorites: 'No favorite stations',
      ra_no_favorites_hint: 'Pick France, Maghreb…\nthen long-press OK on a station.',
      ra_choose: 'Choose a station',
      ra_choose_hint: 'Press OK to listen',
      ra_status_offline: 'Offline',
      ra_status_connecting: 'Connecting…',
      ra_status_live: '● Live',
      ra_status_paused: 'Paused',
      ra_error_not_responding: 'This station is not responding right now.\nTry another one.',
      ra_fav_added: '♥ {name} added to favorite stations',
      ra_fav_removed: '{name} removed from favorite stations'
    }
  });

  /* ------------------------------------------------------------------ Zones et genres (comme Radio.kt) */
  var REGIONS = [
    { id: 'FRANCE', icon: '◉', label: 'ra_region_france', countries: ['FR'] },
    { id: 'MAGHREB', icon: '☾', label: 'ra_region_maghreb', countries: ['MA', 'DZ', 'TN'] },
    { id: 'FRANCOPHONIE', icon: '◆', label: 'ra_region_belgium_switzerland', countries: ['BE', 'CH'] },
    { id: 'WORLD', icon: '◎', label: 'ra_region_world', countries: [] }
  ];

  var GENRES = [
    { id: 'NEWS', label: 'ra_genre_news', keys: ['news', 'info', 'talk', 'actualit', 'généra', 'genera', 'génara', 'genara', 'public radio', 'sport', 'debate'] },
    { id: 'HITS', label: 'ra_genre_hits', keys: ['pop', 'hits', 'top 40', 'top40', 'charts', 'variét', 'variet', 'chanson', 'nrj'] },
    { id: 'DANCE', label: 'ra_genre_dance', keys: ['dance', 'electro', 'house', 'techno', 'trance', 'edm', 'club', 'lounge', 'chill'] },
    { id: 'URBAN', label: 'ra_genre_urban', keys: ['rap', 'hip', 'rnb', 'r&b', 'urban', 'afro'] },
    { id: 'ROCK', label: 'ra_genre_rock', keys: ['rock', 'metal', 'alternative', 'indie', 'punk'] },
    { id: 'RETRO', label: 'ra_genre_retro', keys: ['80', '90', '70', 'oldies', 'retro', 'nostalgie', 'classic hits', 'disco'] },
    { id: 'JAZZ', label: 'ra_genre_jazz', keys: ['jazz', 'soul', 'funk', 'blues'] },
    { id: 'CLASSIC', label: 'ra_genre_classical', keys: ['classical', 'classique', 'opera', 'baroque', 'symphon'] },
    { id: 'WORLDMUSIC', label: 'ra_genre_world_music', keys: ['world', 'reggae', 'arab', 'orient', 'chaabi', 'rai', 'andalou', 'amazigh', 'latin', 'coran', 'quran', 'islam'] },
    { id: 'OTHER', label: 'ra_genre_other', keys: [] }
  ];
  var GENRE_BY_ID = {};
  GENRES.forEach(function (g) { GENRE_BY_ID[g.id] = g; });

  function genreOf(tags, name) {
    var text = (tags.join(' ') + ' ' + name).toLowerCase();
    for (var i = 0; i < GENRES.length; i++) {
      var keys = GENRES[i].keys;
      for (var j = 0; j < keys.length; j++) if (text.indexOf(keys[j]) >= 0) return GENRES[i].id;
    }
    return 'OTHER';
  }
  function genreLabel(id) { var g = GENRE_BY_ID[id]; return g ? T(g.label) : ''; }
  function regionById(id) { for (var i = 0; i < REGIONS.length; i++) if (REGIONS[i].id === id) return REGIONS[i]; return null; }

  /* ------------------------------------------------------------------ Annuaire Radio Browser */
  var MIRRORS = [
    'https://de1.api.radio-browser.info',
    'https://nl1.api.radio-browser.info',
    'https://at1.api.radio-browser.info',
    'https://all.api.radio-browser.info'
  ];

  /** GET sur le premier miroir qui répond (tableau JSON) */
  function apiGet(path) {
    var i = 0;
    function next(last) {
      if (i >= MIRRORS.length) return Promise.reject(last || new Error(T('ra_err_unreachable')));
      var m = MIRRORS[i++];
      return Net.json(m + path, { timeout: 15000 }).then(function (d) {
        if (!Array.isArray(d)) throw new Error(T('ra_err_unreachable'));
        return d;
      }).then(null, function (e) { return next(e); });
    }
    return next(null);
  }

  function str(v) { return v === null || v === undefined ? '' : String(v); }

  function parse(arr) {
    var out = [];
    (arr || []).forEach(function (o) {
      if (!o || typeof o !== 'object') return;
      var url = str(o.url_resolved).trim();
      if (!url) url = str(o.url).trim();
      if (url.indexOf('http') !== 0) return;
      var name = str(o.name).trim().replace(/\s+/g, ' ');
      if (!name) return;
      var logo = str(o.favicon).trim();
      var tags = str(o.tags).split(',').map(function (t) { return t.trim(); }).filter(function (t) { return !!t; });
      var codec = str(o.codec).toUpperCase();
      var bitrate = parseInt(o.bitrate, 10) || 0;
      var q = [];
      if (codec.trim() && codec !== 'UNKNOWN') q.push(codec);
      if (bitrate > 0) q.push(bitrate + ' kb/s');
      out.push({
        id: str(o.stationuuid),
        name: name,
        url: url,
        logo: logo.indexOf('http') === 0 ? logo : null,
        tags: tags,
        country: str(o.countrycode),
        codec: codec,
        bitrate: bitrate,
        hls: parseInt(o.hls, 10) === 1,
        quality: q.join(' · '),
        genre: genreOf(tags, name)
      });
    });
    return out;
  }

  /** Radios d'une zone, les plus écoutées d'abord, sans doublons de nom. */
  function fetchStations(region) {
    var common = 'order=clickcount&reverse=true&hidebroken=true';
    var jobs;
    if (!region.countries.length) jobs = [apiGet('/json/stations/search?' + common + '&limit=400')];
    else jobs = region.countries.map(function (cc) {
      var lang = (cc === 'BE' || cc === 'CH') ? '&language=french' : '';
      return apiGet('/json/stations/search?countrycode=' + cc + lang + '&' + common + '&limit=' + (cc === 'FR' ? 500 : 200));
    });
    return Promise.all(jobs).then(function (arrs) {
      var seen = {}, list = [];
      arrs.forEach(function (a) {
        parse(a).forEach(function (s) {
          // même clé que l'appli Android ; noms sans lettres latines (arabe…) : clé sur le nom complet
          var k = s.name.toLowerCase().replace(/[^a-z0-9]/g, '') || ('#' + s.name.toLowerCase());
          if (seen[k]) return;
          seen[k] = true;
          list.push(s);
        });
      });
      return list;
    });
  }

  function fetchByIds(ids) {
    if (!ids.length) return Promise.resolve([]);
    return apiGet('/json/stations/byuuid?uuids=' + encodeURIComponent(ids.join(','))).then(parse);
  }

  /** Signale l'écoute à l'annuaire (classement des radios populaires), sans données personnelles. */
  function countClick(st) {
    if (!st || !st.id) return;
    Net.text(MIRRORS[0] + '/json/url/' + encodeURIComponent(st.id), { timeout: 15000 }).then(null, function () {});
  }

  /* ------------------------------------------------------------------ État gardé pendant la session (comme le ViewModel Android) */
  var FAV_STORE = 'radio_favorites';
  var V = {
    region: 'FRANCE',      // null = mes radios favorites
    genre: null,           // null = toutes les radios
    now: null,             // radio en cours d'écoute
    radios: {},            // id zone → { loading, stations, error }
    known: {},             // id radio → radio
    favState: null         // { loading, stations }
  };

  function favKeys() { var f = U.store.get(FAV_STORE, []); return Array.isArray(f) ? f : []; }
  function favKey(st) { return 'RADIO:' + st.id; }
  function isFav(st) { return !!st && favKeys().indexOf(favKey(st)) >= 0; }
  function favIds() {
    return favKeys().filter(function (k) { return String(k).indexOf('RADIO:') === 0; }).map(function (k) { return String(k).slice(6); });
  }
  function favCount() { return favIds().length; }

  function sortedFavs(ids) {
    var list = [];
    ids.forEach(function (id) { if (V.known[id]) list.push(V.known[id]); });
    list.sort(function (a, b) { var x = a.name.toLowerCase(), y = b.name.toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; });
    return list;
  }

  /** Liste des radios favorites, complétée par l'annuaire pour celles pas encore chargées. */
  function refreshFavorites(done) {
    var ids = favIds();
    var missing = ids.filter(function (id) { return !V.known[id]; });
    if (!missing.length) { V.favState = { loading: false, stations: sortedFavs(ids) }; if (done) done(); return; }
    if (!V.favState) V.favState = { loading: true, stations: [] };
    fetchByIds(missing).then(function (list) {
      list.forEach(function (s) { V.known[s.id] = s; });
    }, function () {}).then(function () {
      V.favState = { loading: false, stations: sortedFavs(favIds()) };
      if (done) done();
    });
  }

  function ensureRegion(id, done) {
    var cur = V.radios[id];
    if (cur && (cur.loading || !cur.error)) { if (!cur.loading && done) done(); else if (cur.loading && done) cur.waiters.push(done); return; }
    var st = V.radios[id] = { loading: true, stations: [], error: null, waiters: done ? [done] : [] };
    fetchStations(regionById(id)).then(function (list) {
      list.forEach(function (s) { V.known[s.id] = s; });
      st.stations = list;
    }, function (e) {
      st.error = T('ra_err_directory');
    }).then(function () {
      st.loading = false;
      var w = st.waiters; st.waiters = [];
      w.forEach(function (f) { try { f(); } catch (e) {} });
    });
  }

  /* ------------------------------------------------------------------ Mise en page (1920 × 1080) */
  var M = 24, BAR_Y = 126, BAR_H = 84, INFO_Y = BAR_Y + BAR_H + 8, TOP = INFO_Y + 48, BOTTOM = 1080 - M;
  var COLH = BOTTOM - TOP;
  var L = 122 + M;                                 // place pour la barre d'icônes
  var GEN = { x: L, w: 440 };                      // comme Android : genres 230 dp, radios 390 dp
  var STA = { x: GEN.x + GEN.w + M, w: 760 };
  var NOW = { x: STA.x + STA.w + M };
  NOW.w = 1920 - M - NOW.x;
  var LIST_PAD = 12, LIST_TITLE = 0;              // pas de titre de colonne (comme Android)
  var LISTH = COLH - LIST_PAD * 2 - LIST_TITLE;
  var ALL_ID = '__all';
  var AUDIO_RECT = { x: 0, y: 0, w: 1, h: 1 };   // son seul : la zone vidéo reste cachée sous l'en-tête
  var EQ_BARS = 7, EQ_H = 64;

  function injectCss() {
    if (document.getElementById('css-radio')) return;
    var css = [
      '.ra-bar { position:absolute; left:' + L + 'px; right:' + M + 'px; top:' + BAR_Y + 'px; height:' + BAR_H + 'px; display:flex; align-items:center; gap:16px; }',
      '.ra-bar .ra-spacer { flex:1; }',
      '.ra-bar .tab .count.off { display:none; }',
      '.ra-info { position:absolute; left:' + (L + 8) + 'px; right:' + M + 'px; top:' + INFO_Y + 'px; height:40px; display:flex; align-items:center; color:var(--muted); font-size:26px; white-space:nowrap; overflow:hidden; }',
      '.ra-info .ra-count { margin-right:48px; }',
      '.ra-col { position:absolute; top:' + TOP + 'px; height:' + COLH + 'px; padding:' + LIST_PAD + 'px; }',
      '.ra-coltitle { height:' + LIST_TITLE + 'px; display:flex; align-items:center; gap:12px; padding:0 8px; font-size:22px; font-weight:700; color:var(--muted); text-transform:uppercase; letter-spacing:1px; }',
      '.ra-coltitle .ra-sub { color:var(--accent); text-transform:none; letter-spacing:0; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }',
      '.ra-msg { position:absolute; left:0; right:0; top:0; padding:80px 34px; text-align:center; color:var(--muted); font-size:26px; line-height:1.5; white-space:pre-line; }',
      '.ra-msg.danger { color:var(--danger); }',
      '.ra-msg .ra-heart { font-size:96px; color:var(--accent); line-height:1.1; }',
      '.ra-msg .ra-big { font-size:30px; font-weight:700; color:#fff; margin:8px 0 10px; }',
      '.ra-logo { position:relative; overflow:hidden; display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg, var(--violet), #1a0b2e); color:var(--accent); font-weight:800; flex:0 0 auto; }',
      '.ra-logo img { position:absolute; left:0; top:0; width:100%; height:100%; object-fit:cover; background:#fff; }',
      '.ra-row .ra-name { font-size:26px; font-weight:500; }',
      '.ra-row.focused .ra-name, .ra-row.selected .ra-name { font-weight:700; }',
      '.ra-row .ra-meta { font-size:19px; margin-top:2px; }',
      '.ra-row .ra-mark { font-size:28px; font-weight:700; color:var(--accent); flex:0 0 auto; }',
      '.ra-row.focused .ra-mark { color:var(--on-accent); }',
      '.ra-now { position:absolute; left:' + NOW.x + 'px; top:' + TOP + 'px; width:' + NOW.w + 'px; height:' + COLH + 'px; padding:30px; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; }',
      '.ra-now > * + * { margin-top:20px; }',
      '.ra-now .ra-badge { width:128px; height:128px; border-radius:50%; background:rgba(26,11,46,.85); border:6px solid var(--accent); color:var(--accent); display:flex; align-items:center; justify-content:center; font-size:56px; }',
      '.ra-now .ra-ring { padding:10px; border:5px solid var(--violet-light); border-radius:52px; }',
      '.ra-now .ra-ring.on { border-color:var(--accent); }',
      '.ra-now .ra-title { font-size:44px; font-weight:800; color:var(--accent); line-height:1.25; max-height:100px; overflow:hidden; max-width:100%; }',
      '.ra-now .ra-hint { font-size:28px; color:var(--muted); }',
      '.ra-now .ra-chip { font-size:26px; padding:8px 24px; }',
      '.ra-now .ra-err { color:var(--danger); font-size:26px; line-height:1.4; white-space:pre-line; }',
      '.ra-eq { height:' + EQ_H + 'px; display:flex; align-items:flex-end; gap:9px; }',
      '.ra-eq > div { width:14px; border-radius:5px; background:var(--accent); transition:height .2s; }',
      '.ra-eq > div.alt { background:var(--violet-light); }',
      /* ---- comme Android ---- */
      '.ra-coltitle { display:none; }',
      
      
      '.ra-gen .row-item { height:88px; }',
      /* lignes de radio : simples, dorées au focus, violettes pour la radio en écoute */
      '.ra-screen .ra-row, body.lp-diamond .ra-screen .ra-row { height:112px; border:0 !important; border-radius:16px; background:transparent !important; box-shadow:none !important; padding:12px 16px !important; }',
      '.ra-screen .ra-row:after, .ra-screen .ra-row:before { display:none !important; }',
      '.ra-screen .ra-row.selected, body.lp-diamond .ra-screen .ra-row.selected { background:#4a1f73 !important; }',
      '.ra-screen .ra-row.focused, body.lp-diamond .ra-screen .ra-row.focused { background:var(--accent) !important; color:var(--on-accent); }',
      '.ra-screen .ra-row.focused .ra-meta.muted { color:rgba(26,11,46,.75); }',
      '.ra-row .ra-name { font-size:30px; }',
      '.ra-row .ra-meta { font-size:22px; margin-top:4px; }',
      '.ra-row .ra-logo { margin-right:8px; }'
    ].join('\n');
    document.head.appendChild(el('style#css-radio', { text: css }));
  }

  /* ------------------------------------------------------------------ Éléments d'interface */
  function initials(name) { return (name || '♪').slice(0, 2).toUpperCase(); }

  function stationLogo(st, size) {
    var box = el('div.ra-logo', { style: { width: size + 'px', height: size + 'px', borderRadius: Math.round(size / 6) + 'px', fontSize: Math.round(size / 3) + 'px' } },
      [st ? initials(st.name) : '♪']);
    if (st && st.logo) box.appendChild(el('img', { src: st.logo, alt: '', onerror: function () { if (this.parentNode) this.parentNode.removeChild(this); } }));
    return box;
  }

  function metaLine(st) {
    return [genreLabel(st.genre), st.quality].filter(function (x) { return !!x; }).join('  ·  ');
  }

  function makeTab(icon, label, onSelect) {
    var count = el('span.count.off');
    var t = el('div.tab.focusable', null, [el('span', { text: icon }), el('span', { text: label }), count]);
    t.addEventListener('select', onSelect);
    t._count = count;
    return t;
  }
  function setTab(t, selected, n) {
    if (selected) t.classList.add('selected'); else t.classList.remove('selected');
    if (n === null || n === undefined) t._count.classList.add('off');
    else { t._count.textContent = String(n); t._count.classList.remove('off'); }
  }

  /* ------------------------------------------------------------------ Écran */
  var S = null;

  function render(params) {
    injectCss();
    if (S) cleanup(S);
    params = params || {};
    if (params.region !== undefined) {
      V.region = params.region === null || params.region === 'favorites' ? null : (regionById(params.region) ? params.region : V.region);
      V.genre = null;
    }
    var s = S = { alive: true, pstate: 'idle', err: null, token: 0, eqTimer: null, stations: [], all: [], byGenre: {}, pendingFocus: true };

    var root = el('div.ra-screen', { style: { position: 'absolute', left: '0', top: '0', right: '0', bottom: '0' } });
    root.appendChild(UI.header(T('ra_title')));
    root.appendChild(window.LPRail('radio'));
    root.classList.add('lp-dark');

    /* --- barre du haut : zones + lecture / pause */
    s.favTab = makeTab('★', T('ra_favorites'), function () { selectRegion(null); });
    s.regionTabs = REGIONS.map(function (r) {
      var t = makeTab(r.icon, T(r.label), function () { selectRegion(r.id); });
      t._region = r.id;
      return t;
    });
    s.action = UI.button(T('ra_listen'), '▶', { primary: true, onSelect: actionPressed });
    s.actionIc = s.action.querySelector('.ic');
    s.actionT = s.action.querySelector('.t');
    var barKids = [s.favTab].concat(s.regionTabs).concat([el('div.ra-spacer'), s.action]);
    root.appendChild(el('div.ra-bar', null, barKids));

    s.count = el('span.ra-count');
    root.appendChild(el('div.ra-info', null, [s.count, el('span', { text: T('ra_help') })]));

    /* --- colonne 1 : genres */
    s.genList = new UI.VList({
      height: LISTH, rowH: 104, items: [],
      idOf: function (g) { return g.id; },
      render: function (g, i, st) { return UI.categoryRow(g.name, g.count, st); },
      onFocus: function (g) { selectGenre(g.id); },
      onSelect: function (g) { selectGenre(g.id); if (s.stations.length) Nav.focus(s.staList); }
    });
    root.appendChild(el('div.panel.ra-col.ra-gen', { style: { left: GEN.x + 'px', width: GEN.w + 'px' } }, [
      el('div.ra-coltitle', { text: T('ra_genres') }), s.genList.el
    ]));

    /* --- colonne 2 : radios */
    s.staList = new UI.VList({
      height: LISTH, rowH: 116, items: [],
      idOf: function (st) { return st.id; },
      render: stationRow,
      empty: emptyStations,
      onSelect: function (st) {
        if (!st) return;
        if (V.now && V.now.id === st.id && s.pstate === 'playing') Player.pause(); else play(st);
      },
      onLong: function (st) { toggleFav(st); }
    });
    s.staSub = el('span.ra-sub');
    root.appendChild(el('div.panel.ra-col', { style: { left: STA.x + 'px', width: STA.w + 'px' } }, [
      el('div.ra-coltitle', null, [el('span', { text: T('ra_stations') }), el('span', { text: '·' }), s.staSub]),
      s.staList.el
    ]));

    /* --- colonne 3 : en écoute */
    s.now = el('div.panel.ra-now');
    root.appendChild(s.now);
    s.root = root;

    // Données : favoris toujours rafraîchis (compteur), zone affichée chargée si besoin
    refreshFavorites(function () { if (s.alive) dataArrived(null); });
    if (V.region !== null) ensureRegion(V.region, function () { if (s.alive) dataArrived(V.region); });
    REGIONS.forEach(function (r) { if (r.id !== V.region && V.radios[r.id] && V.radios[r.id].loading) ensureRegion(r.id, function () { if (s.alive) dataArrived(r.id); }); });

    refresh(true);
    return root;
  }

  function stationRow(st, i, state) {
    var onAir = !!V.now && V.now.id === st.id;
    var fav = isFav(st);
    return el('div.row-item.ra-row' + (state.focused ? '.focused' : '') + (onAir ? '.selected' : ''), { style: { padding: '10px 16px' } }, [
      stationLogo(st, 84),
      el('div', { style: { flex: '1', minWidth: '0' } }, [
        el('div.ra-name.ellipsis', { text: st.name }),
        el('div.ra-meta.ellipsis.muted', { text: metaLine(st) })
      ]),
      onAir ? el('span.ra-mark', { text: '♪' }) : null,
      fav ? el('span.ra-mark', { text: '♥' }) : null
    ]);
  }

  function emptyStations() {
    var vs = viewState();
    if (!vs || vs.loading) return el('div.ra-msg', { style: { position: 'relative', height: '600px', padding: '0' } }, [window.LPLoader(T('ra_loading'), 'radio')]);
    if (vs.error) return el('div.ra-msg.danger', { text: vs.error });
    if (V.region === null) {
      return el('div.ra-msg', null, [
        el('div.ra-heart', { text: '♡' }),
        el('div.ra-big', { text: T('ra_no_favorites') }),
        el('div', { text: T('ra_no_favorites_hint'), style: { fontSize: '22px' } })
      ]);
    }
    return el('div.ra-msg', { text: T('ra_empty') });
  }

  function viewState() { return V.region === null ? V.favState : V.radios[V.region]; }

  /** Recalcule listes, onglets, compteur et panneau. resetStations : nouvelle liste (zone / genre changés). */
  function refresh(resetStations) {
    var s = S;
    if (!s) return;
    var vs = viewState();
    var all = (vs && !vs.loading && vs.stations) ? vs.stations : [];
    var byGenre = {};
    all.forEach(function (st) { (byGenre[st.genre] || (byGenre[st.genre] = [])).push(st); });
    if (V.genre !== null && !byGenre[V.genre]) V.genre = null;
    s.all = all; s.byGenre = byGenre;
    s.stations = V.genre === null ? all : byGenre[V.genre];

    // onglets
    setTab(s.favTab, V.region === null, favCount());
    s.regionTabs.forEach(function (t) {
      var r = V.radios[t._region];
      setTab(t, V.region === t._region, r && !r.loading && r.stations.length ? r.stations.length : null);
    });

    // compteur
    var region = V.region === null ? null : regionById(V.region);
    if (region) s.count.textContent = T('ra_count_region', { n: all.length, region: T(region.label) });
    else s.count.textContent = T(all.length > 1 ? 'ra_favorite_count_other' : 'ra_favorite_count_one', { n: all.length });
    s.staSub.textContent = region ? T(region.label) : T('ra_favorites');

    // genres
    var gens = [{ id: ALL_ID, name: T('ra_all_stations'), count: all.length }];
    GENRES.forEach(function (g) { if (byGenre[g.id]) gens.push({ id: g.id, name: T(g.label), count: byGenre[g.id].length }); });
    var selId = V.genre === null ? ALL_ID : V.genre;
    s.genList.selectedId = selId;
    s.genList.setItems(gens, true);
    if (Nav.current !== s.genList) {
      for (var i = 0; i < gens.length; i++) if (gens[i].id === selId) { s.genList.setIndex(i); break; }
    }

    // radios
    s.staList.setItems(s.stations, !resetStations);
    if (resetStations) s.staList.setIndex(Math.max(0, indexOfNow()));

    updatePlayback();
  }

  function indexOfNow() {
    if (!V.now) return -1;
    for (var i = 0; i < S.stations.length; i++) if (S.stations[i].id === V.now.id) return i;
    return -1;
  }

  /** Données reçues de l'annuaire (zone id, ou null pour les favoris) */
  function dataArrived(id) {
    var s = S;
    if (!s) return;
    var shown = V.region === id;
    refresh(shown);
    if (shown && s.pendingFocus) {
      s.pendingFocus = false;
      if (s.stations.length && Nav.current !== s.staList) setTimeout(function () { if (s.alive && s.stations.length) Nav.focus(s.staList); }, 150);
    }
  }

  function selectRegion(id) {
    var s = S;
    V.genre = null;
    if (id === null) {
      V.region = null;
      s.pendingFocus = true;
      refresh(true);
      refreshFavorites(function () { if (s.alive && V.region === null) dataArrived(null); });
      return;
    }
    V.region = id;
    s.pendingFocus = true;
    refresh(true);
    ensureRegion(id, function () { if (s.alive && V.region === id) dataArrived(id); else if (s.alive) refresh(false); });
  }

  function selectGenre(id) {
    var g = id === ALL_ID ? null : id;
    if (g === V.genre) return;
    V.genre = g;
    refresh(true);
  }

  function toggleFav(st) {
    var s = S;
    if (!st) return;
    V.known[st.id] = st;
    var keys = favKeys(), k = favKey(st), i = keys.indexOf(k);
    if (i >= 0) keys.splice(i, 1); else keys.push(k);
    U.store.set(FAV_STORE, keys);
    UI.toast(T(i >= 0 ? 'ra_fav_removed' : 'ra_fav_added', { name: st.name }), 2000);
    refreshFavorites(function () { if (s.alive) refresh(false); });
  }

  /* ------------------------------------------------------------------ Lecture */
  function play(st) {
    var s = S;
    if (!st) return;
    V.now = st;
    s.err = null;
    var token = ++s.token;
    s.pstate = 'buffering';
    Player.setRect(AUDIO_RECT);
    Player.play(st.url, {
      onState: function (x) {
        if (!s.alive || token !== s.token) return;
        s.pstate = x;
        if (x === 'playing') s.err = null;
        updatePlayback();
      },
      onError: function () {
        if (!s.alive || token !== s.token) return;
        s.err = T('ra_error_not_responding');
        s.pstate = 'idle';
        updatePlayback();
      }
    }, { live: true });
    countClick(st);
    updatePlayback();
  }

  function listen() {
    var s = S;
    if (!V.now) return;
    if (s.pstate === 'idle' || s.err) play(V.now); else Player.resume();
  }

  function actionPressed() {
    var s = S;
    if (!s) return;
    if (!V.now) { App.go('live'); return; }
    if (s.pstate === 'playing' || s.pstate === 'buffering') Player.pause();
    else listen();
  }

  /** Bouton lecture/pause, liste (♪) et panneau « en écoute » */
  function updatePlayback() {
    var s = S;
    if (!s) return;
    var active = s.pstate === 'playing' || s.pstate === 'buffering';
    // Comme Android : pas de bouton tant qu'aucune radio n'est choisie (« TV en direct » est dans la barre d'icônes)
    var showAct = !!V.now;
    s.action.style.display = showAct ? '' : 'none';
    s.action.classList.toggle('focusable', showAct);
    if (!V.now) { s.actionIc.textContent = '▶'; s.actionT.textContent = T('ra_listen'); }
    else if (active) { s.actionIc.textContent = '❚❚'; s.actionT.textContent = T('ra_pause'); }
    else { s.actionIc.textContent = '▶'; s.actionT.textContent = T('ra_listen'); }
    s.staList.selectedId = V.now ? V.now.id : undefined;
    s.staList.redraw();
    renderNow();
  }

  function renderNow() {
    var s = S;
    var box = s.now, st = V.now;
    var playing = s.pstate === 'playing';
    box.innerHTML = '';
    stopEq();
    if (!st) {
      box.appendChild(el('div.ra-badge', { text: '▶' }));
      box.appendChild(el('div', { text: T('ra_choose'), style: { fontSize: '36px', fontWeight: '700' } }));
      box.appendChild(el('div.ra-hint', { text: T('ra_choose_hint') }));
      return;
    }
    box.appendChild(el('div.ra-ring' + (playing ? '.on' : ''), null, [stationLogo(st, 200)]));
    box.appendChild(el('div.ra-title', { text: (isFav(st) ? '♥ ' : '') + st.name }));
    var meta = metaLine(st);
    if (meta) box.appendChild(el('div.ra-hint', { text: meta }));
    var status = s.err ? T('ra_status_offline') : s.pstate === 'buffering' ? T('ra_status_connecting') : playing ? T('ra_status_live') : T('ra_status_paused');
    box.appendChild(el('span.chip.ra-chip' + (playing ? '.hl' : ''), { text: status }));
    if (s.err) { box.appendChild(el('div.ra-err', { text: s.err })); return; }
    var eq = el('div.ra-eq', null, []);
    s.eqBars = [];
    for (var i = 0; i < EQ_BARS; i++) {
      var b = el('div' + (i % 2 ? '.alt' : ''), { style: { height: Math.round(EQ_H * 0.15) + 'px' } });
      s.eqBars.push(b);
      eq.appendChild(b);
    }
    box.appendChild(eq);
    if (playing) startEq();
  }

  /** Petites barres qui bougent pendant l'écoute (boucle simple, comme sur Android). */
  function startEq() {
    var s = S;
    stopEq();
    s.eqTimer = setInterval(function () {
      if (!s.alive || !s.eqBars) return;
      s.eqBars.forEach(function (b) { b.style.height = Math.round(EQ_H * (0.2 + Math.random() * 0.8)) + 'px'; });
    }, 220);
  }
  function stopEq() { var s = S; if (s && s.eqTimer) { clearInterval(s.eqTimer); s.eqTimer = null; } }

  /** CH +/− : radio précédente / suivante de la liste affichée */
  function step(delta) {
    var s = S;
    var n = s.stations.length;
    if (!n) return;
    var base = indexOfNow();
    var i = base < 0 ? s.staList.index : ((base + delta) % n + n) % n;
    s.staList.setIndex(i);
    play(s.stations[i]);
  }

  /* ------------------------------------------------------------------ Cycle de vie */
  function cleanup(s) {
    s.alive = false;
    if (s.eqTimer) clearInterval(s.eqTimer);
    s.eqTimer = null;
  }

  App.register('radio', {
    render: render,

    firstFocus: function () { return S ? S.staList : null; },

    key: function (k) {
      var s = S;
      if (!s) return false;
      if (k === 'back') return false;                 // l'appli revient à l'écran précédent (leave arrête le son)
      if (k === 'playpause') {
        if (!V.now) return true;
        if (s.pstate === 'playing' || s.pstate === 'buffering') Player.pause(); else listen();
        return true;
      }
      if (k === 'play') { if (V.now && s.pstate !== 'playing' && s.pstate !== 'buffering') listen(); return true; }
      if (k === 'pause') { Player.pause(); return true; }
      if (k === 'stop') { if (s.pstate !== 'idle') { s.token++; Player.stop(); s.pstate = 'idle'; updatePlayback(); } return true; }
      if (k === 'chup' || k === 'chdown') { step(k === 'chup' ? -1 : 1); return true; }
      return false;
    },

    leave: function () {
      var s = S;
      if (!s) return;
      cleanup(s);
      Player.stop();
      Player.setRect(null);
      S = null;
    }
  });
})();

;
