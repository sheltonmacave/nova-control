use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UsbDeviceSummary {
    pub vid: String,
    pub pid: String,
    pub model_name: String,
    pub status: String,
    pub connection_mode: String,
    pub vendor_hid_present: bool,
    pub interface_count: usize,
}

#[cfg(windows)]
pub fn scan_gamesir_usb() -> Vec<UsbDeviceSummary> {
    use std::collections::BTreeMap;
    use windows_sys::Win32::Devices::DeviceAndDriverInstallation::{
        DIGCF_DEVICEINTERFACE, DIGCF_PRESENT, SetupDiDestroyDeviceInfoList,
        SetupDiEnumDeviceInterfaces, SetupDiGetClassDevsW, SetupDiGetDeviceInterfaceDetailW,
        SP_DEVICE_INTERFACE_DATA, SP_DEVICE_INTERFACE_DETAIL_DATA_W,
    };
    use windows_sys::Win32::Devices::HumanInterfaceDevice::HidD_GetHidGuid;

    let mut hid_guid = unsafe { std::mem::zeroed() };
    unsafe { HidD_GetHidGuid(&mut hid_guid) };

    let dev_info = unsafe {
        SetupDiGetClassDevsW(
            &hid_guid,
            std::ptr::null(),
            std::ptr::null_mut(),
            DIGCF_PRESENT | DIGCF_DEVICEINTERFACE,
        )
    };
    if dev_info == -1 || dev_info == 0 {
        return Vec::new();
    }

    // Group by (vid, pid)
    let mut grouped: BTreeMap<(String, String), (bool, usize)> = BTreeMap::new();
    let mut index: u32 = 0;

    loop {
        let mut iface: SP_DEVICE_INTERFACE_DATA = unsafe { std::mem::zeroed() };
        iface.cbSize = std::mem::size_of::<SP_DEVICE_INTERFACE_DATA>() as u32;

        let ok = unsafe {
            SetupDiEnumDeviceInterfaces(
                dev_info,
                std::ptr::null(),
                &hid_guid,
                index,
                &mut iface,
            )
        };
        if ok == 0 {
            break;
        }
        index += 1;

        let mut required_size: u32 = 0;
        unsafe {
            SetupDiGetDeviceInterfaceDetailW(
                dev_info,
                &iface,
                std::ptr::null_mut(),
                0,
                &mut required_size,
                std::ptr::null_mut(),
            );
        }
        if required_size == 0 {
            continue;
        }

        let mut buffer = vec![0u8; required_size as usize];
        let detail_ptr = buffer.as_mut_ptr() as *mut SP_DEVICE_INTERFACE_DETAIL_DATA_W;
        unsafe {
            (*detail_ptr).cbSize = std::mem::size_of::<SP_DEVICE_INTERFACE_DETAIL_DATA_W>() as u32;
        }

        let ok_detail = unsafe {
            SetupDiGetDeviceInterfaceDetailW(
                dev_info,
                &iface,
                detail_ptr,
                required_size,
                std::ptr::null_mut(),
                std::ptr::null_mut(),
            )
        };
        if ok_detail == 0 {
            continue;
        }

        let path_ptr = unsafe { (*detail_ptr).DevicePath.as_ptr() };
        let path = unsafe { wide_ptr_to_string(path_ptr) }.to_lowercase();

        if !path.contains("vid_3537") {
            continue;
        }

        let pid = extract_hex_tag(&path, "pid_").unwrap_or_else(|| "0000".to_string());
        let is_vendor_hid = path.contains("mi_02") || pid == "2106";
        let entry = grouped
            .entry(("3537".to_string(), pid))
            .or_insert((false, 0));
        if is_vendor_hid {
            entry.0 = true;
        }
        entry.1 += 1;
    }

    unsafe {
        SetupDiDestroyDeviceInfoList(dev_info);
    }

    grouped
        .into_iter()
        .map(|((vid, pid), (vendor_hid_present, interface_count))| {
            let (status, connection_mode) = match pid.as_str() {
                "1040" => (
                    "Active".to_string(),
                    "USB Cable / Paired 2.4 GHz Dongle (XInput)".to_string(),
                ),
                "2106" => (
                    "Standby".to_string(),
                    "2.4 GHz Dongle Idle (Unpaired)".to_string(),
                ),
                _ => ("Detected".to_string(), "Unknown GameSir Mode".to_string()),
            };

            UsbDeviceSummary {
                vid: format!("0x{}", vid.to_uppercase()),
                pid: format!("0x{}", pid.to_uppercase()),
                model_name: "GameSir T4 Nova Lite".to_string(),
                status,
                connection_mode,
                vendor_hid_present,
                interface_count,
            }
        })
        .collect()
}

#[cfg(not(windows))]
pub fn scan_gamesir_usb() -> Vec<UsbDeviceSummary> {
    Vec::new()
}

#[cfg(windows)]
unsafe fn wide_ptr_to_string(ptr: *const u16) -> String {
    let mut len = 0usize;
    while unsafe { *ptr.add(len) } != 0 {
        len += 1;
    }
    let slice = unsafe { std::slice::from_raw_parts(ptr, len) };
    String::from_utf16_lossy(slice)
}

#[cfg(windows)]
fn extract_hex_tag(path: &str, tag: &str) -> Option<String> {
    let start = path.find(tag)? + tag.len();
    let rest = &path[start..];
    if rest.len() >= 4 {
        Some(rest[..4].to_string())
    } else {
        None
    }
}
