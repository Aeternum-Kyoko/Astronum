#![windows_subsystem = "windows"]
use std::{env,fs,io,net::{TcpListener,TcpStream},os::windows::process::CommandExt,path::PathBuf,process::{Command,Stdio},thread,time::Duration};

fn run(home: &PathBuf) -> io::Result<()> {
    let edge = ["ProgramFiles(x86)", "ProgramFiles","LOCALAPPDATA"].iter()
        .filter_map(env::var_os).map(|p|PathBuf::from(p).join("Microsoft/Edge/Application/msedge.exe"))
        .find(|p|p.is_file()).ok_or_else(||io::Error::other("Microsoft Edge was not found"))?;
    let check=env::args().any(|v|v=="--server-only");
    let address="127.0.0.1:3211";
    let listener=TcpListener::bind(address)?;
    let log=fs::File::create(home.join("server.log"))?;
    let mut app=Command::new(home.join("node.exe"));
    app.current_dir(home.join("app")).arg("server.js")
        .env("HOSTNAME","127.0.0.1").env("PORT","3211")
        .env("ASTRONUM_HOME",home).env("ASTRONUM_OFFLINE","1")
        .env("NEXT_TELEMETRY_DISABLED","1").env("NODE_ENV","production")
        .creation_flags(0x08000000).stdin(Stdio::null()).stdout(log.try_clone()?).stderr(log);
    drop(listener);
    let mut server=app.spawn()?;
    let result=(||->io::Result<()>{
        for _ in 0..200 {
            if server.try_wait()?.is_some(){return Err(io::Error::other("Server failed. See server.log"));}
            if TcpStream::connect(address).is_ok(){
                if check {server.wait()?;return Ok(())}
                let mut profile=std::ffi::OsString::from("--user-data-dir=");
                profile.push(home.join("desktop-profile"));
                Command::new(edge).arg(profile).args(["--no-first-run","--disable-background-mode",
                    "--edge-skip-compat-layer-relaunch","--disable-background-networking","--disable-sync","--no-default-browser-check",
                    "--app=http://127.0.0.1:3211/kundali"]).status()?;
                return Ok(())
            }
            thread::sleep(Duration::from_millis(100));
        }
        Err(io::Error::other("Startup timed out"))
    })();
    let _=server.kill();
    let _=server.wait();
    result
}

fn main(){
    let home=env::current_exe().unwrap().parent().unwrap().to_path_buf();
    if let Err(error)=run(&home){
        let message=format!("Could not open Astronum. Check if it is already running.\n{}",error);
        let _=fs::write(home.join("startup-error.txt"),&message);
        #[link(name="user32")]
        extern "system" {fn MessageBoxW(hwnd:usize,text:*const u16,title:*const u16,flags:u32)->i32;}
        let wide=|s:&str|s.encode_utf16().chain(Some(0)).collect::<Vec<_>>();
        unsafe{MessageBoxW(0,wide(&message).as_ptr(),wide("Astronum").as_ptr(),16);}
    }
}
